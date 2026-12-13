function DependencyGraph({ graph }) {
  const nodes = graph?.nodes || [];
  const edges = graph?.edges || [];

  return (
    <section className="panel graph-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Project structure</p>
          <h2>Dependency graph</h2>
        </div>
        <span className="count-pill">{edges.length} edges</span>
      </div>
      {nodes.length === 0 ? (
        <p className="muted-copy">No source files were included in this graph.</p>
      ) : (
        <div className="graph-nodes" aria-label="Dependency graph files">
          {nodes.map((node) => (
            <span className="file-chip" key={node.path}>{node.path}</span>
          ))}
        </div>
      )}
      {edges.length === 0 ? (
        <p className="muted-copy graph-empty">
          No project-local imports connect these files.
        </p>
      ) : (
        <ul className="graph-edge-list">
          {edges.map((edge, index) => (
            <li className="graph-edge" key={`${edge.from}-${edge.to}-${index}`}>
              <span className="graph-edge__file">{edge.from}</span>
              <svg
                className="graph-edge__arrow"
                viewBox="0 0 40 16"
                role="img"
                aria-label="depends on"
              >
                <path d="M1 8h34m-7-6 7 6-7 6" />
              </svg>
              <span className="graph-edge__file">{edge.to}</span>
              <small>{edge.kind === 're-export' ? 're-exports' : 'imports'} {edge.specifier}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default DependencyGraph;
