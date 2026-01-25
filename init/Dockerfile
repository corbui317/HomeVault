FROM node:18-alpine

WORKDIR /app

# Copy the generation script (uses only Node.js built-in modules)
COPY generate-config.js .

# Run the configuration generator
CMD ["node", "generate-config.js"]
