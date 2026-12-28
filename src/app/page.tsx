import { PROFILE } from "@/data/profile";
import { PROJECTS } from "@/data/projects";

// Página provisória, sem estilo: o visual novo ainda vai ser definido.
export default function Home() {
  return (
    <main>
      <h1>{PROFILE.name}</h1>
      <p>{PROFILE.role}</p>
      <h2>Projetos</h2>
      <ul>
        {PROJECTS.map((p) => (
          <li key={p.id}>
            <h3>{p.name}</h3>
            <p>{p.desc}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
