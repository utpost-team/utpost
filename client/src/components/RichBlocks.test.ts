import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/vue'
import RichBlocks from './RichBlocks.vue'

// M9 steg 4: guidens text kommer som block. Testet visar att kind avgör elementet (h2/h3, p,
// ul/li) och att allt som står i texten förblir text – även en <script>-tagg.
const run = (text: string, extra = {}) => ({
  text,
  bold: false,
  italic: false,
  href: null,
  ...extra,
})
const block = (kind: string, extra = {}) => ({ kind, level: null, runs: [], items: [], ...extra })

describe('RichBlocks', () => {
  it('rubriker blir h2/h3 efter nivå, stycken p och listor ul med li', () => {
    const { container } = render(RichBlocks, {
      props: {
        blocks: [
          block('heading', { level: 2, runs: [run('Leden')] }),
          block('paragraph', { runs: [run('Börja vid '), run('stugan', { bold: true })] }),
          block('heading', { level: 3, runs: [run('Packlista')] }),
          block('list', {
            items: [
              { runs: [run('Karta')] },
              { runs: [run('Mer om kompasser', { href: '/guider/kompass' })] },
            ],
          }),
        ],
      },
    })

    expect(screen.getByRole('heading', { level: 2, name: 'Leden' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Packlista' })).toBeInTheDocument()
    expect(container.querySelectorAll('p')).toHaveLength(1)
    expect(screen.getByText('stugan').tagName).toBe('STRONG')
    const items = container.querySelectorAll('ul > li')
    expect(items).toHaveLength(2)
    expect(items[0].querySelector('p')).toBeNull()
    expect(screen.getByRole('link', { name: 'Mer om kompasser' })).toHaveAttribute(
      'href',
      '/guider/kompass',
    )
  })

  it('en <script> i texten blir text, inte kod', () => {
    const { container } = render(RichBlocks, {
      props: {
        blocks: [
          block('heading', { level: 2, runs: [run('<script>alert(1)</script>')] }),
          block('list', { items: [{ runs: [run('<img src=x onerror=alert(1)>')] }] }),
        ],
      },
    })

    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('<script>alert(1)</script>')).toBeInTheDocument()
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument()
  })

  it('okända block hoppas över', () => {
    const { container } = render(RichBlocks, {
      props: { blocks: [block('quote', { runs: [run('Citat')] })] },
    })
    expect(container.textContent).toBe('')
  })
})
