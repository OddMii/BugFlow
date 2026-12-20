import app from "./app";
import { env } from "./env";

app.listen(env.PORT, () => console.log(`Server on http://localhost:${env.PORT}`));
