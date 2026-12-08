declare module '@devvit/client' {
  export const context: {
    postData?: Record<string, string | number | boolean>;
    userId?: string;
  };
}
