/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,

  // Exclude transformers from server bundle — it only runs in the browser worker
  serverExternalPackages: ['@huggingface/transformers'],


  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Required for SharedArrayBuffer (ONNX multi-threaded WASM)
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ];
  },

};

export default nextConfig;
