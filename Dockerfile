# 三端由同一个 Node 进程提供。运行目录只拷贝服务端依赖的源码与构建产物。
FROM node:24-alpine
WORKDIR /app
COPY package.json ./
COPY server/ server/
COPY src/domain/ src/domain/
COPY src/features/ai/*.ts src/features/ai/
COPY dist/index.html dist/index.html
RUN mkdir /data && chown node:node /data
ENV LAB_HOST=0.0.0.0 LAB_DATA=/data TZ=Asia/Shanghai
EXPOSE 8080 8081 8082
USER node
CMD ["node","--experimental-strip-types","server/serve.mjs"]
