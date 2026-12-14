import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Cover from './Cover'
import { CloseIcon, PlusIcon, CheckIcon } from './Icons'
import { getDetails, peekDetails, discogsUrl } from '../lib/discogs'
import { groupBySide, listenLinks } from '../lib/tracks'
import { t, tn } from '../lib/i18n'

function PlayIcon(p) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </svg>
  )
}

// Aperçu d'un disque trouvé dans la recherche, avant de l'ajouter :
// grande pochette, genres, titres et liens d'écoute, pour reconnaître un album dont on ne connaît pas le nom.
// status : 'wish' | 'owned' | null ; busy : un ajout est en cours
export default function ReleasePreview({ item, status, busy, onWish, onOwned, onGotIt, onClose }) {
  const known = peekDetails(item)
  const [details, setDetails] = useState(known?.data ?? null)
  const [error, setError] = useState(null)
  const closeRef = useRef(null)

  useEffect(() => {
    if (known?.fresh) return
    let alive = true
    getDetails(item)
      .then((d) => alive && setDetails(d))
      .catch((e) => alive && !known && setError(e.message))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item])

  // Échap ferme l'aperçu seulement (pas la recherche ni le panneau en dessous)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const sides = useMemo(() => groupBySide(details?.tracklist ?? []), [details])
  const trackCount = sides.reduce((n, g) => n + g.tracks.length, 0)
  const tags = [...(details?.genres ?? []), ...(details?.styles ?? [])].filter((x, i, a) => a.indexOf(x) === i).slice(0, 6)
  const smallBtn = 'rounded-full px-4 py-2.5 text-sm transition disabled:opacity-50'

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      <div
        className="sheet-up flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 pb-5 pt-4">
          <div className="flex justify-end">
            <button
              ref={closeRef}
              onClick={onClose}
              aria-label={t('Fermer')}
              className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-raised hover:text-paper"
            >
              <CloseIcon width={20} height={20} />
            </button>
          </div>

          <div className="flex items-end gap-4">
            <Cover url={details?.cover_url || item.cover_url} className="h-32 w-32 shrink-0 overflow-hidden rounded-xl shadow-lg sm:h-36 sm:w-36" />
            <div className="min-w-0 pb-1">
              <h2 className="break-words font-display text-2xl font-black uppercase leading-none">{item.title}</h2>
              <p className="mt-1.5 truncate text-sm font-medium">{item.artist}</p>
              <p className="mt-0.5 text-xs text-muted">{[item.year, item.kind].filter(Boolean).join(' · ')}</p>
            </div>
          </div>

          {tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {tags.map((g) => (
                <span key={g} className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">{g}</span>
              ))}
            </div>
          )}

          {/* Écouter : le plus utile pour reconnaître un album */}
          <section className="mt-5">
            <h3 className="mb-2 text-xs font-medium uppercase tracking-[0.15em] text-muted">{t('Écouter')}</h3>
            <div className="flex flex-wrap gap-2">
              {listenLinks(item).map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm font-medium transition hover:border-accent hover:bg-raised"
                >
                  <PlayIcon className="text-accent" /> {l.label}
                </a>
              ))}
            </div>
          </section>

          <section className="mt-5">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <h3 className="text-xs font-medium uppercase tracking-[0.15em] text-muted">{t('Titres')}</h3>
              {trackCount > 0 && <p className="font-mono text-[11px] text-muted">{tn(trackCount, '{n} titre', '{n} titres')}</p>}
            </div>
            {!details && !error && (
              <p className="flex items-center gap-2 py-3 text-sm text-muted">
                <span className="h-4 w-4 animate-rotate rounded-full border-2 border-line border-t-accent" /> {t('Chargement…')}
              </p>
            )}
            {error && <p className="py-3 text-sm text-muted">{t('Impossible de charger les détails : {error}', { error })}</p>}
            {details && trackCount === 0 && <p className="py-3 text-sm text-muted">{t('Aucun titre connu pour ce disque.')}</p>}
            {sides.map((g) => (
              <div key={g.side ?? 'all'} className="mt-2">
                {g.side && <p className="mb-0.5 font-display text-sm font-black uppercase">{t('Face {side}', { side: g.side })}</p>}
                <ol className="divide-y divide-line/70 text-sm">
                  {g.tracks.map((tx, i) => (
                    <li key={`${tx.position}-${i}`} className="flex items-baseline gap-3 py-2">
                      <span className="w-8 shrink-0 font-mono text-xs text-muted">{tx.position}</span>
                      <span className="min-w-0 flex-1 break-words">{tx.title}</span>
                      {tx.duration && <span className="shrink-0 font-mono text-xs text-muted">{tx.duration}</span>}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </section>

          <a
            href={discogsUrl(item)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block text-sm text-muted underline-offset-4 transition hover:text-paper hover:underline"
          >
            {t('Voir sur Discogs')} ↗
          </a>
        </div>

        {/* Actions toujours visibles en bas */}
        <div className="flex shrink-0 items-center gap-2 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          {status === 'owned' ? (
            <span className="flex items-center gap-1.5 text-sm text-muted">
              <CheckIcon width={16} height={16} /> {t('Dans ma collection')}
            </span>
          ) : status === 'wish' ? (
            <>
              <span className="mr-auto flex items-center gap-1.5 text-sm text-accent">
                <CheckIcon width={16} height={16} /> {t('Dans mes souhaits')}
              </span>
              <button onClick={onGotIt} disabled={busy} className={`${smallBtn} border border-line font-medium hover:border-accent`}>
                {t("Je l'ai")}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onWish}
                disabled={busy}
                className={`${smallBtn} flex flex-1 items-center justify-center gap-1.5 bg-accent font-bold text-ink hover:bg-accent-soft`}
              >
                <PlusIcon width={15} height={15} /> {t('Souhait')}
              </button>
              <button onClick={onOwned} disabled={busy} className={`${smallBtn} flex-1 border border-line font-medium hover:border-accent`}>
                {t("Je l'ai")}
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}