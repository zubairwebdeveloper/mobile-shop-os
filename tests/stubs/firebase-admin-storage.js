export const getStorage = () => ({
  bucket: () => ({
    name: "test-bucket.appspot.com",
    file: (path) => ({ save: async (buf, opts) => { (globalThis.__uploads ??= []).push({ path, buf, opts }); } }),
  }),
});
