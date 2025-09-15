export const Router = {
  routes: {},
  notFound: null,
  register(path, handler){
    Router.routes[path] = handler;
  },
  setNotFound(handler){ Router.notFound = handler; },
  start(){
    window.addEventListener("hashchange", Router.resolve);
    Router.resolve();
  },
  resolve(){
    const hash = location.hash.slice(1) || "/";
    const [path, ...rest] = hash.split("?")[0].split("/").filter(Boolean);
    const full = "/" + (path||"");
    const param = rest[0];
    const handler = Router.routes[full] || Router.routes["/"] || Router.notFound;
    handler?.(param);
  }
};