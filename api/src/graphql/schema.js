export const typeDefs = /* GraphQL */ `
  type Guide {
    id: ID!
    slug: String!
    title: String!
    region: String!
    difficulty: String!
    lengthKm: Float!
    heroImage: String
    published: Boolean!
    updatedAt: String!
    "Guidens text ur CMS:et (M9), som data. Tom lista = texten kunde inte hämtas"
    body: [Block!]!
    "Kort ingress ur CMS:et, för listor"
    ingress: String
    "Redaktionens notiser som gäller just den här guiden (M9) – ur CMS:et, ihopkopplade här"
    notices: [Notice!]!
  }

  "En textbit i ett stycke. Rich text som data: klienten bestämmer hur fet text och länkar ser ut."
  type TextRun {
    text: String!
    bold: Boolean!
    italic: Boolean!
    "Vart textbiten länkar, om den är en länk"
    href: String
  }

  type Paragraph {
    runs: [TextRun!]!
  }

  "Ett block i en rich text-text. kind: paragraph, heading eller list – vad blocket ÄR, inte hur det ser ut"
  type Block {
    kind: String!
    "Rubriknivå (2 eller 3) när kind är heading"
    level: Int
    "Texten för paragraph och heading"
    runs: [TextRun!]!
    "Punkterna när kind är list"
    items: [Paragraph!]!
  }

  "En notis från redaktionen. Innehållet bor i CMS:et (M9), inte i databasen."
  type Notice {
    id: ID!
    title: String!
    "info eller varning – vad notisen ÄR, inte vilken färg den har"
    level: String!
    body: [Paragraph!]!
    "Vilken guide notisen gäller. Tom = gäller hela Utpost"
    guideSlug: String
    "published, draft eller changed. Annat än published syns bara i förhandsgranskningen"
    status: String!
  }

  type User {
    id: ID!
    displayName: String!
  }

  type Photo {
    id: ID!
    filename: String!
    width: Int!
    height: Int!
  }

  type LogPoint {
    recordedAt: String!
    lat: Float!
    lon: Float!
    elevationM: Int
    heartRate: Int
  }

  type Tour {
    id: ID!
    title: String!
    startedAt: String!
    distanceM: Int!
    notes: String
    user: User!
    guide: Guide
    photos: [Photo!]!
    logs: [LogPoint!]!
  }

  type Query {
    "Alla guider, senast uppdaterad först"
    guides: [Guide!]!
    "Antal guider – för startsidan, som bara visar siffran (M10)"
    guideCount: Int!
    "Publicerade guider, nyast först – det startsidan kallar populärast"
    popularGuides(limit: Int = 6): [Guide!]!
    guide(slug: String!): Guide
    regions: [String!]!
    "Redaktionens notiser. preview: true visar även utkast – kräver inloggning med rollen editor"
    notices(preview: Boolean = false): [Notice!]!
    "Senaste turerna"
    tours(limit: Int = 50): [Tour!]!
    "Den inloggade användarens egna turer, senast först – kräver inloggning"
    myTours(limit: Int = 50): [Tour!]!
    tour(id: ID!): Tour
  }

  input CreateTourInput {
    title: String!
    guideId: ID
    startedAt: String!
    distanceM: Int!
    notes: String
  }

  type Mutation {
    "Kräver inloggning: Authorization: Bearer <token>"
    createTour(input: CreateTourInput!): Tour!
  }
`;
