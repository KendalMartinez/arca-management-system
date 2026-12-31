import express from "express";
import helmet from "helmet";
import api from "./routes/api.js";
import { manejadorErrores } from "./middleware/manejador-errores.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "1mb" }));

app.use("/api", api);
app.use((_request, response) => {
  response.status(404).json({ error: "Ruta no encontrada." });
});
app.use(manejadorErrores);

export default app;
