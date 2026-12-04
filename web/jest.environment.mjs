import JSDOMEnvironment from 'jest-environment-jsdom';

/**
 * jsdom simula el navegador pero no expone `Response`, `Request` ni `Headers`
 * (tampoco `fetch`). Se les pasan las clases reales de Node para que las
 * pruebas del cliente HTTP construyan respuestas de verdad, sin objetos a medias.
 */
export default class FetchJSDOMEnvironment extends JSDOMEnvironment {
  constructor(...args) {
    super(...args);
    this.global.Response = Response;
    this.global.Request = Request;
    this.global.Headers = Headers;
  }
}
