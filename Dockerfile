# 将构建好的单文件页面放进 Nginx 静态托管。本项目是离线单机原型，无后端依赖。
FROM nginx:alpine
COPY dist/index.html /usr/share/nginx/html/index.html
