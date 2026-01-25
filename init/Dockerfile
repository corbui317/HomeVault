FROM node:18-alpine

WORKDIR /app

# Copy the generation script
COPY generate-config.js .
COPY package.json* ./

# Install dependencies if any (currently none, but keeping for future)
RUN if [ -f package.json ]; then npm ci --only=production; fi

# Make script executable
RUN chmod +x generate-config.js

# Run the configuration generator
CMD ["node", "generate-config.js"]
