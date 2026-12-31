import { useState } from "react";
import { Configuracion } from "./subsistemas/administracion-seguridad/configuracion/Configuracion";
import "./App.css";

function App() {
  const [configurar, setConfigurar] = useState(false);
  if (configurar) return <main className="app-shell"><Configuracion volver={() => setConfigurar(false)} /></main>;
  return (
    <main className="app-shell">
      <section className="welcome-card" aria-labelledby="app-title">
        <p className="eyebrow">Academia ARCA Formación y Capacitación</p>
        <h1 id="app-title">ARCA Management System</h1>
        <p>Sistema de gestión académica y financiera.</p>
        <button className="principal" onClick={() => setConfigurar(true)}>Configurar cuentas de la empresa</button>
      </section>
    </main>
  );
}

export default App;
