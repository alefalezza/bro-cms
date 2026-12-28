import { describe, expect, it } from 'vitest'
import { findBrokenLinks, githubSlug, websiteLink } from './links'

describe('links of the guide', () => {
  it.each([
    ['Un sito in più lingue', 'un-sito-in-più-lingue'],
    ['La prima volta, con GitHub Pages!', 'la-prima-volta-con-github-pages'],
  ])('give the heading "%s" the identifier of GitHub', (heading, slug) => {
    expect(githubSlug(heading)).toBe(slug)
  })

  it('lead to the index instead of README.md, and leave the others unchanged', () => {
    expect(['README.md', './README.md#indice', '04-pagine.md', 'https://github.com/a/b/blob/main/README.md'].map(websiteLink))
      .toEqual(['index.md', './index.md#indice', '04-pagine.md', 'https://github.com/a/b/blob/main/README.md'])
  })

  it('are reported when their page or heading does not exist', () => {
    const pages = new Map([
      ['index.html', '<a href="./a.html#più">1</a><a class="x" href="/base/a.html">2</a><a href="./b.html">3</a><a href="./a.html#altro">4</a>'],
      ['a.html', '<h2 id="più"></h2><a href="/base/">5</a><a href="#pi%C3%B9">6</a><a href="../">7</a><a href="https://example.com/x">8</a>'],
    ])

    expect(findBrokenLinks(pages, '/base/')).toEqual([{ page: 'index.html', href: './b.html' }, { page: 'index.html', href: './a.html#altro' }])
  })
})
