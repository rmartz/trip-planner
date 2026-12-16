import { noSaveWording } from "./no-save-wording.ts";
import { ruleTester } from "./rule-tester.ts";

ruleTester.run("no-save-wording", noSaveWording, {
  valid: [
    "export const A_COPY = { submitButton: 'Add expense' } as const;",
    "export const A_COPY = { updateButton: 'Update dates' } as const;",
    // Keys are identifiers, not copy.
    "export const A_COPY = { save: 'Update dates' } as const;",
    "export const A_COPY = { 'Save': 'Update dates' } as const;",
    // Status text is not a call to action.
    "export const A_COPY = { savedText: 'Saved', savingText: 'Saving…' } as const;",
    'export const A_COPY = { error: "Couldn\'t save your dates." } as const;',
    "export const A_COPY = { count: (n: number) => `${String(n)} saved` } as const;",
    // An expression leads the text, so it doesn't start with "Save".
    "export const A_COPY = { label: (n: string) => `${n} Save` } as const;",
    // Type-level strings and module names aren't copy either.
    "type Action = 'save' | 'cancel';",
    "interface ActionCopy { 'save': string }",
    "export const A_COPY = { cancel: 'Cancel' } satisfies Partial<Record<'save' | 'cancel', string>>;",
    "import { x } from 'save-button';",
    "export { x } from 'save-button';",
    "export * from 'save-button';",
  ],
  invalid: [
    {
      code: "export const A_COPY = { saveButton: 'Save' } as const;",
      errors: [{ messageId: "save" }],
    },
    {
      code: "export const A_COPY = { submit: 'SAVE' } as const;",
      errors: [{ messageId: "save" }],
    },
    {
      code: "export const A_COPY = { submit: 'Save changes' } as const;",
      errors: [{ messageId: "save" }],
    },
    {
      code: "export const A_COPY = { nested: { submit: 'Save expense' } } as const;",
      errors: [{ messageId: "save" }],
    },
    {
      code: "export const A_COPY = { submit: (n: number) => `Save ${String(n)} items` } as const;",
      errors: [{ messageId: "save" }],
    },
    {
      // Deliberately strict: status text that starts with the word is rejected.
      code: "export const A_COPY = { error: 'Save failed. Try again.' } as const;",
      errors: [{ messageId: "save" }],
    },
  ],
});
