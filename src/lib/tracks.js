// Outils partagés entre la fiche d'un disque et l'aperçu des résultats de recherche

// Positions « A1, A2, B1… » -> faces du vinyle ; sinon une seule liste
export function groupBySide(tracks) {
  const songs = tracks.filter((tx) => tx.position) // on ignore les titres de section de Discogs
  const sides = songs.map((tx) => /^([A-Z])\d*/i.exec(tx.position)?.[1]?.toUpperCase())
  if (sides.some((s) => !s) || new Set(sides).size < 2) return [{ side: null, tracks: songs }]
  const groups = []
  songs.forEach((tx, i) => {
    const last = groups[groups.length - 1]
    if (last && last.side === sides[i]) last.tracks.push(tx)
    else groups.push({ side: sides[i], tracks: [tx] })
  })
  return groups
}

// Liens d'écoute : une recherche « artiste + titre » sur chaque service
export const listenLinks = (v) => {
  const q = encodeURIComponent(`${v.artist} ${v.title}`)
  return [
    { label: 'Spotify', href: `https://open.spotify.com/search/${q}` },
    { label: 'YouTube', href: `https://www.youtube.com/results?search_query=${q}` },
    { label: 'Apple Music', href: `https://music.apple.com/search?term=${q}` },
  ]
}