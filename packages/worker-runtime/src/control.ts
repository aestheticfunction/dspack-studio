/** The startup measurement's control: a Worker that does nothing at startup. Its cost is subtracted. */
export default {
  async fetch(): Promise<Response> {
    return new Response("ready");
  },
};
