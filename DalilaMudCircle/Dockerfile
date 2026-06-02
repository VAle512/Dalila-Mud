# --- Build stage --------------------------------------------------------
FROM debian:11-slim AS build

RUN apt-get update && apt-get install -y --no-install-recommends \
        gcc make libc6-dev libcrypt-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build
COPY . .

# Bypass the interactive license-acceptance step (the licheck script isn't shipped here)
RUN touch src/.accepted \
    && cd src \
    && make ../bin/circle MYFLAGS="-std=gnu89 -w -fcommon"

# --- Runtime stage ------------------------------------------------------
FROM debian:11-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
        libcrypt1 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --create-home --home-dir /app mud

WORKDIR /app

COPY --from=build /build/bin/ ./bin/
COPY --from=build /build/lib/ ./lib/

RUN chown -R mud:mud /app
USER mud

EXPOSE 6888

# CircleMUD must be launched from the directory that contains `lib/`
CMD ["./bin/circle", "6888"]
