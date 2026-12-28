/** Blocks that a cell can contain in a word processor. In Markdown a cell is one line of text. */
const blocks = 'p, div, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, pre, hr, br, table, caption, thead, tbody, tfoot, tr, td, th'
/** Limit for the size that a page declares, which can be any number. */
const maxSpan = 50

/** Makes tables like those of Markdown: one row of headers, rows of the same length, and one line in each cell. */
export function simplifyTables(html: string): string {
  // What was copied inside Bro is already as the editor wants it.
  if (!/<table/i.test(html) || html.includes('data-pm-slice')) return html
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  for (const table of body.querySelectorAll('table')) {
    // A table inside a cell has become text.
    if (!table.isConnected) continue
    for (const cell of [...table.rows].flatMap((row) => [...row.cells])) {
      for (const block of cell.querySelectorAll(blocks)) block.replaceWith(' ', ...block.childNodes, ' ')
    }
    separateCells(table)
  }
  return body.innerHTML
}

/** Adds an empty cell for each place that a merged cell covers, and at the end of short rows. */
function separateCells(table: HTMLTableElement) {
  const rows = [...table.rows]
  const grid: (HTMLTableCellElement | null)[][] = rows.map(() => [])
  rows.forEach((row, top) => {
    let left = 0
    for (const cell of row.cells) {
      while (grid[top][left] !== undefined) left += 1
      const width = Math.min(cell.colSpan, maxSpan)
      const height = Math.min(cell.rowSpan || 1, rows.length - top)
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) grid[top + y][left + x] = x + y === 0 ? cell : null
      }
    }
  })
  const columns = Math.max(0, ...grid.map((cells) => cells.length))
  const body = document.createElement('tbody')
  for (const [y, cells] of grid.entries()) {
    const row = body.insertRow()
    // The editor accepts headers only in the first row, and only headers there.
    if (y === 0) row.dataset.isHeader = 'true'
    for (let x = 0; x < columns; x += 1) {
      const cell = row.appendChild(document.createElement(y === 0 ? 'th' : 'td'))
      const source = cells[x]
      if (!source) continue
      cell.append(...source.childNodes)
      cell.style.textAlign = source.style.textAlign
    }
  }
  table.replaceChildren(body)
}
