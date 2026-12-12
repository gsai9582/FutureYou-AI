FROM node:24-bookworm-slim
WORKDIR /app
ENV PORT=3000 DATA_DIR=/data
RUN mkdir -p /data && chown node:node /data
COPY package.json index.html planner.js server.js ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
