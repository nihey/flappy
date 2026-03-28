"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const socket_1 = require("./extensions/socket");
exports.default = {
    /**
     * An asynchronous register function that runs before
     * your application is initialized.
     *
     * This gives you an opportunity to extend code.
     */
    register( /* { strapi } */) { },
    /**
     * An asynchronous bootstrap function that runs before
     * your application gets started.
     *
     * This gives you an opportunity to set up your data model,
     * run jobs, or perform some special logic.
     */
    bootstrap({ strapi }) {
        // Initialize Socket.IO
        const httpServer = strapi.server.httpServer;
        const io = (0, socket_1.initializeSocket)(httpServer);
        console.log('[Strapi] Socket.IO initialized successfully');
        console.log(`[Strapi] Server running on http://localhost:${strapi.config.get('server.port')}`);
    },
};
