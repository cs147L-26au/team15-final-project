import assert from "node:assert/strict";
import { test } from "node:test";

import { cleanTagName, createTag, findTagName } from "../src/lib/tags.ts";

test("cleanTagName trims and collapses spaces", () => {
  assert.equal(cleanTagName("  desk   lamp "), "desk lamp");
  assert.equal(cleanTagName("   "), "");
});

test("findTagName matches existing tags in any capitalization", () => {
  const tags = ["Books", "Desk lamp"];
  assert.equal(findTagName(tags, "books"), "Books");
  assert.equal(findTagName(tags, " DESK  LAMP "), "Desk lamp");
  assert.equal(findTagName(tags, "Plants"), null);
});

test("createTag sends the cleaned name and returns the tag", async () => {
  let sent;
  const client = {
    rpc: async (name, args) => {
      sent = { name, args };
      return { data: { id: "t1", name: "Plants", created_at: "" }, error: null };
    },
  };
  assert.deepEqual(await createTag(client, "  Plants "), { id: "t1", name: "Plants" });
  assert.deepEqual(sent, { name: "create_tag", args: { tag_name: "Plants" } });
});

test("createTag surfaces errors", async () => {
  const client = { rpc: async () => ({ data: null, error: new Error("offline") }) };
  await assert.rejects(() => createTag(client, "Plants"), /offline/);
});
