#!/usr/bin/env node
// M9 steg 4: flyttar alla guider ur Postgres (guides.body_html) till Contentful.
//
//   npm run cms:migrate-guides              – skapar/uppdaterar innehållstypen Guide och alla guider
//   npm run cms:migrate-guides -- --dry-run – läser guiderna och visar vad som skulle skickas, utan Contentful
//
// Kräver i .env (se .env.example): CONTENTFUL_SPACE_ID, CONTENTFUL_MANAGEMENT_TOKEN, och en databas
// med guider – DATABASE_URL, annars compose-databasen på localhost:5433 (npm run db:up + npm run seed).
//
// Går att köra flera gånger: posterna heter guide-<guides.id> och skrivs på plats, så inget dubbleras.
// Bara det som ändrats skrivs om. Guider som inte är publicerade i databasen blir utkast i Contentful.
// Anropen stryps till högst 6 i sekunden (gratisnivån tillåter 7); svarar Contentful 429 väntar
// skriptet så länge X-Contentful-RateLimit-Reset säger och försöker igen. Logiken: api/src/cms/guide-migration.js.
import { pool } from '../api/src/db/client.js';
import { createCmaClient, migrateGuides, guideFields, entryId } from '../api/src/cms/guide-migration.js';

const dryRun = process.argv.includes('--dry-run');
const space = process.env.CONTENTFUL_SPACE_ID;
const token = process.env.CONTENTFUL_MANAGEMENT_TOKEN;
const environment = process.env.CONTENTFUL_ENVIRONMENT ?? 'master';
if (!dryRun && (!space || !token)) {
  console.error('Saknar CONTENTFUL_SPACE_ID eller CONTENTFUL_MANAGEMENT_TOKEN i .env – se .env.example.');
  process.exit(1);
}

const readGuides = async () => {
  try {
    const { rows } = await pool.query('select id, title, body_html, published from guides order by id');
    return rows;
  } catch (err) {
    throw new Error(`Kunde inte läsa guiderna ur Postgres (${err.message}). Kör npm run db:up och npm run seed, eller sätt DATABASE_URL.`);
  }
};

try {
  const rows = await readGuides();
  if (!rows.length) throw new Error('Tabellen guides är tom – kör npm run seed först.');

  if (dryRun) {
    for (const row of rows) {
      const f = guideFields(row, 'sv');
      console.log(`${entryId(row.id).padEnd(9)} ${row.published ? 'publicerad' : 'utkast    '}  ${f.text.sv.content.length} block  ${f.ingress.sv}`);
    }
    console.log(`\nTorrkörning: ${rows.length} guider, inget skickat. Första guidens rich text:`);
    console.log(JSON.stringify(guideFields(rows[0], 'sv').text.sv, null, 2));
  } else {
    console.log(`Space ${space}, miljö ${environment}: ${rows.length} guider ur Postgres`);
    const { cma, stats } = createCmaClient({ space, environment, token });
    const s = await migrateGuides({ cma, rows, log: console.log });
    console.log(`
Klart: ${s.created} skapade, ${s.updated} uppdaterade, ${s.unchanged} oförändrade.
       ${s.published} publicerade nu, ${s.drafts} utkast (${s.unpublished} avpublicerade).
       ${stats.calls} anrop till Content Management API (${stats.retries} omförsök efter 429).`);
  }
} catch (err) {
  console.error(`✗ ${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
