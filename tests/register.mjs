// `node --import ./tests/register.mjs --test tests/unit tests/integration`
// Koi extra dependency nahi: Node ka built-in test runner + chhota resolver ("@/" alias aur server-only stubs).
import { register } from "node:module";
register("./loader.mjs", import.meta.url);
