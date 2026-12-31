import "dotenv/config";
import createApp from "./app.js";

/**
 * Starts the Air Cargo Management API server.
 */
const PORT = Number(process.env.PORT) || 5000;

const app = createApp();

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});