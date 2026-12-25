import EXAMPLES from '../data/examples.js';

export default function ExampleQueries({ onLoad, title = 'Example Queries' }) {
  return (
    <section className="examples">
      <h2>{title}</h2>
      <p className="soft mb-0">Click one to run it. It also fills in the search form, so you can go on from there.</p>
      <ul>
        {Object.entries(EXAMPLES).map(([key, ex]) => (
          <li key={key}>
            <button type="button" className="btn" title={ex.title} onClick={() => onLoad(ex)}>
              {ex.label}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
