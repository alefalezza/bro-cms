import { githubTokenCreationUrl } from '../auth/githubAuth'

export function EmptyRepositoryState() {
  return (
    <section className="card" aria-labelledby="empty-repositories-title">
      <h3 id="empty-repositories-title">Nessun repository accessibile</h3>
      <p>
        <a href="https://github.com/new" target="_blank" rel="noreferrer">Crea un repository su GitHub</a>
        {' '}e torna qui. Se ne hai già uno,{' '}
        <a href={githubTokenCreationUrl} target="_blank" rel="noreferrer">crea un token che lo includa</a>.
      </p>
    </section>
  )
}
