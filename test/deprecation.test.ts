import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { satteriRelativeMarkdownLinks } from "../dist/index.js";

const SRC = fileURLToPath(new URL("./fixtures/src", import.meta.url));
const fileURL = pathToFileURL(path.join(SRC, "content", "blog", "post.md"));

// The visitor context is faked so both paths run whichever satteri is installed.
test("warns once, and only when falling back to setProperty", async () => {
    const warnings: string[] = [];
    process.on("warning", (warning: NodeJS.ErrnoException) => {
        if (warning.code === "SRML_DEP_SATTERI") {
            warnings.push(warning.name);
        }
    });
    const visit = satteriRelativeMarkdownLinks({ srcDir: SRC }).link as (
        node: unknown,
        ctx: unknown,
    ) => void;
    const urls: string[] = [];
    const record = (_node: unknown, _key: string, url: string) => urls.push(url);
    const run = (ctx: object) => visit({ type: "link", url: "./other.md" }, { fileURL, ...ctx });

    run({ setField: record });
    await setImmediate();
    assert.deepEqual(warnings, []);

    run({ setProperty: record });
    run({ setProperty: record });
    await setImmediate();
    assert.deepEqual(warnings, ["DeprecationWarning"]);
    assert.deepEqual(urls, ["/blog/other", "/blog/other", "/blog/other"]);
});
