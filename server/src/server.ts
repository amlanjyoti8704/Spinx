import app from "./app.js";
import http from "http";
import { env } from "./config/env.js";
import { connectDB } from "./config/database.js";
import { initSocket } from "./modules/chat/socket.js"
import { initializeQdrant } from "./config/qdrant.js";

async function bootstrap() {
    await connectDB();

    // Ensure Qdrant is connected and collection exists
    await initializeQdrant();

    const server=http.createServer(app);
    
    initSocket(server);

    server.listen(env.PORT, "0.0.0.0", () => {
        console.log(`🚀 Server running on port ${env.PORT}`);
    });
}

bootstrap();