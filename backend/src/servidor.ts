import "dotenv/config";
import app from "./app.js";

const port = Number(process.env.PORT ?? 4510);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT debe ser un número entero entre 1 y 65535.");
}

app.listen(port, "127.0.0.1", () => {
  console.log(`API de ARCA disponible en http://127.0.0.1:${port}`);
});
