import './App.css';
import { InteractiveDemo } from './components/InteractiveDemo';
import { contentTypeBuilderTour } from './data/contentTypeBuilderTour';

export function App() {
  return (
    <main className="page">
      <article className="article">
        <section className="overviewSection">
          <h2 className="heading">Overview</h2>
          <InteractiveDemo tour={contentTypeBuilderTour} />
          <p className="caption">
            The Content-type Builder allows creating and managing content-types in Strapi:
            <strong> Collection types</strong> for managing multiple entries,
            <strong> Single types</strong> for single-entry content, and reusable
            <strong> Components</strong> shared across models.
          </p>
        </section>
      </article>
    </main>
  );
}

export default App;
