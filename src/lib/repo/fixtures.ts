import type { Collection, Item, PlannerImage } from '../domain'

// Sample data for local development and the e2e test (PLANNER_DATA=fake).
// Dates are fixed around December 2026, matching the wireframe.

export function fixtureImage(pageId: string, n: number): PlannerImage {
  const key = `sample-${n}`
  return { pageId, fileKey: key, name: `${key}.jpg`, src: `/api/img/${pageId}/${key}` }
}

const EDITED = '2026-12-01T00:00:00.000Z'

function it(id: string, o: Partial<Item>, imgs: number[] = []): Item {
  return {
    id, title: 'Untitled', line: null, type: null, status: null, start: null, end: null, collectionId: null,
    images: imgs.map((n) => fixtureImage(id, n)), link: null, client: null, stage: null,
    format: null, hook: null, platform: null, colour: null, lastEdited: EDITED, ...o,
  }
}

export function seedCollections(): Collection[] {
  return [
    { id: 'col-ss27', name: 'SS27 Drop 01', line: 'bluu', season: 'SS27', cover: fixtureImage('col-ss27', 1), link: null },
    { id: 'col-gu', name: '()gu Holiday merch', line: '()gu', season: 'SS27', cover: fixtureImage('col-gu', 4), link: null },
    { id: 'col-ins', name: 'INS Last 02', line: 'INS', season: 'SS27', cover: fixtureImage('col-ins', 5), link: null },
    { id: 'col-aw27', name: 'AW27 Concepts', line: 'bluugu', season: 'AW27', cover: null, link: null },
  ]
}

export function seedItems(): Item[] {
  return [
    it('it-teaser', { title: 'SS27 teaser reel', line: 'bluu', type: 'Content', status: 'Ready', start: '2026-12-18', collectionId: 'col-ss27', format: 'reel', platform: 'instagram', hook: 'Something is coming' }, [2]),
    it('it-lookbook', { title: 'Lookbook carousel', line: 'bluu', type: 'Content', status: 'In progress', start: '2026-12-18', collectionId: 'col-ss27', format: 'carousel', platform: 'instagram' }, [3]),
    it('it-orr', { title: 'ORR × bluugu — Disney / Mickey', line: 'Commission & Collab', type: 'Commission / Collab', status: 'In progress', start: '2026-11-27', end: '2026-12-18', client: 'ORR', stage: '3D / Sampling' }, [6]),
    it('it-web', { title: 'SS27 product pages live', line: 'bluu', type: 'Website live', status: 'Ready', start: '2026-12-20', collectionId: 'col-ss27' }, [1]),
    it('it-drop', { title: 'SS27 Drop 01', line: 'bluu', type: 'Product drop', status: 'Ready', start: '2026-12-21', collectionId: 'col-ss27' }, [1, 2, 3]),
    it('it-tee', { title: 'Eye tee — black', line: 'bluu', type: 'Product dev', status: 'In progress', start: '2026-12-21', collectionId: 'col-ss27' }, [2]),
    it('it-gu-keyring', { title: '()gu keyring', line: '()gu', type: 'Product dev', status: 'In progress', start: '2026-12-15', end: '2026-12-19', collectionId: 'col-gu' }, [4]),
    it('it-gu-drop', { title: '()gu holiday drop', line: '()gu', type: 'Product drop', status: 'Idea', start: '2026-12-23', collectionId: 'col-gu' }, [4]),
    it('it-ins-last', { title: 'INS last 02 — EU41 fit check', line: 'INS', type: 'Product dev', status: 'In progress', start: '2026-12-17', collectionId: 'col-ins' }, [5]),
    it('it-ins-post', { title: 'INS behind the last', line: 'INS', type: 'Content', status: 'Idea', start: '2026-12-22', collectionId: 'col-ins', format: 'still', platform: 'tiktok' }),
    it('it-art', { title: 'bluugu painting series', line: 'bluugu', type: 'Content', status: 'Idea', start: '2026-12-26', collectionId: 'col-aw27', format: 'carousel', platform: 'instagram' }),
    it('it-commission', { title: 'Studio commission — stage set', line: 'Commission & Collab', type: 'Commission / Collab', status: 'In progress', start: '2026-12-01', end: '2026-12-17', client: 'Studio K', stage: 'Revisions' }, [6]),
    it('it-aw27-dev', { title: 'AW27 outerwear sample', line: 'bluugu', type: 'Product dev', status: 'Idea', start: '2027-02-10', collectionId: 'col-aw27' }),
    it('it-trip', { title: 'China trip', line: 'Commission & Collab', type: 'Event', status: 'Ready', start: '2026-12-14', end: '2026-12-28', client: 'ORR' }),
    it('it-messy', { title: 'Untitled', start: '2026-12-19' }),
    it('it-nodate', { title: 'Someday idea', line: 'bluu', type: 'Content' }),
  ]
}

/** Placeholder files served for fake images: key → public path. */
export function fixtureFileUrl(key: string): string | null {
  return /^sample-[1-6]$/.test(key) ? `/fixtures/${key}.jpg` : null
}
