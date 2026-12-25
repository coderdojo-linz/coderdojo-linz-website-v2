declare namespace App {
  interface Locals {
    /** The signed-in person. Set by the middleware on all pages below /mentoren-bereich. */
    person: import('./lib/schema').Person;
  }
}
