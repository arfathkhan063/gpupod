// All copy from https://gpupod.run (captured 2026-12-19). Sections import from here.
export const APP_URL = "https://app.gpupod.run/login";

export const nav = {
  links: [
    { label: "Products", href: "#products" },
    { label: "Why rent", href: "#compare" },
    { label: "GPUs", href: "#gpus" },
    { label: "Company", href: "#company" },
  ],
  signIn: { label: "Sign in", href: APP_URL },
  cta: { label: "Rent a product", href: APP_URL },
};

export const hero = {
  title: ["Rent the AI product,", "not the server."],
  sub: "A ready chat model, image studio or transcription service on a GPU that is yours alone, for as long as you need it, with unlimited use while it runs.",
  durationPresets: [
    { label: "1 hour", hours: 1 },
    { label: "8 hours", hours: 8 },
    { label: "1 day", hours: 24 },
    { label: "1 week", hours: 168 },
    { label: "1 month", hours: 720 },
  ],
  gstRate: 0.18,
  note: "Ready in about a minute. Billed per second from prepaid credit, so stopping early costs less.",
};

export const features = [
  { title: "Unlimited usage", body: "No per-token or per-request charges. You pay for the time it runs." },
  { title: "A GPU only you use", body: "Your prompts and files stay on a card no other customer can reach." },
  { title: "Ready to use", body: "Model, drivers and API come set up. You get a link and a key." },
  { title: "Stop any time", body: "Billed per second, so you only pay for the time it actually runs." },
];

export const compare = {
  title: "Why rent instead of paying per token",
  sub: "Per-token APIs get expensive as soon as your app gets busy. A rented product costs the same whether you send ten requests or ten thousand.",
  columns: ["Pay-per-token API", "Rented product"],
  rows: [
    { label: "Price", perToken: "Grows with every request", rented: "Set by the hours you run it" },
    { label: "Usage", perToken: "Rate limits and quotas", rented: "Unlimited, up to what the GPU can do" },
    { label: "Your data", perToken: "Processed on shared servers", rented: "Stays on a GPU only you use" },
    { label: "Models", perToken: "The provider's own", rented: "Open models, or your own" },
    { label: "Billing", perToken: "Usually in USD, abroad", rented: "INR with a GST invoice" },
  ],
};

export const products = {
  title: "Products you can rent",
  sub: "Each includes its GPU, setup and running, with unlimited use. Live prices per hour, before GST.",
  items: [
    { name: "Private chat API", tagline: "OpenAI-compatible endpoint", model: "Llama 3.1 8B Instruct", gpu: "RTX 4090", price: 1.13, youGet: "OpenAI-compatible API", cta: "Rent chat API" },
    { name: "Large model endpoint", tagline: "For demanding internal tools", model: "Llama 3.1 70B, 4-bit", gpu: "A100 80GB", price: 2.63 },
    { name: "Image studio", tagline: "ComfyUI in your browser", model: "Stable Diffusion XL", gpu: "L40S", price: 1.38 },
    { name: "Transcription", tagline: "Speech to text, many languages", model: "Whisper large-v3", gpu: "L4", price: 0.88 },
    { name: "Notebook workspace", tagline: "CUDA ready, for teams and classes", model: "JupyterLab + PyTorch 2.5", gpu: "RTX 4090", price: 1.13 },
    { name: "Fine-tuning studio", tagline: "Train on your data, keep the weights", model: "LoRA on Llama or Qwen", gpu: "H100 SXM", price: 5.5 },
  ],
};

export const useCases = {
  title: "Who rents what",
  items: [
    { duration: "Runs for a month", title: "A support team's chatbot", body: "A private chat API answers customers all day, with no bill that grows with each conversation.", stack: "Private chat API · RTX 4090" },
    { duration: "Runs for a day", title: "An agency's campaign shoot", body: "An image studio turns out product visuals for a launch, then is switched off.", stack: "Image studio · L40S" },
    { duration: "Runs for 8 hours", title: "A college lab session", body: "Students share a ready notebook workspace for the day's class, with no setup on their laptops.", stack: "Notebook workspace · RTX 4090" },
  ],
};

export const gpus = {
  title: "Or rent a GPU for your own model",
  sub: "Any container image on the same GPUs. Live starting prices per GPU-hour.",
  cta: "See every GPU",
  items: [
    { name: "B200", price: 11.25, memory: "180 GB", use: "Frontier training" },
    { name: "H200 SXM", price: 6.63, memory: "141 GB", use: "Large-model training" },
    { name: "H100 SXM", price: 5.5, memory: "80 GB", use: "Fast inference and training" },
    { name: "A100 80GB", price: 2.63, memory: "80 GB", use: "70B models in 4-bit" },
    { name: "L40S", price: 1.38, memory: "48 GB", use: "Images and video" },
    { name: "RTX 4090", price: 1.13, memory: "24 GB", use: "7B–13B models, notebooks" },
    { name: "L4", price: 0.88, memory: "24 GB", use: "Speech and light inference" },
    { name: "A40", price: 0.75, memory: "48 GB", use: "Rendering on a budget" },
  ],
};

export const company = {
  title: "Run by an Indian company you can invoice",
  sub: "GPUPod is built and operated by Deepsoch AI Private Limited. Every top-up gets a GST tax invoice your finance team can file.",
  facts: [
    { label: "Company", value: "Deepsoch AI Private Limited" },
    { label: "GSTIN", value: "29AALCD7580N1ZQ" },
    { label: "Office", value: "HSR Layout, Bengaluru, Karnataka" },
    { label: "Payments", value: "UPI, cards and netbanking, in INR" },
  ],
};

export const faq = [
  { q: "Is usage really unlimited?", a: "Yes. There is no charge per token, request or image. You pay for the time it runs; how much you use it is up to you and the GPU." },
  { q: "How am I billed?", a: "Per second, from prepaid credit you top up in INR by UPI, card or netbanking. Stop it any time and billing stops that second." },
  { q: "How long can I keep it running?", a: "As long as your credit lasts. Top up any time from the dashboard, and stop it whenever you are done." },
  { q: "Is the GPU shared with anyone?", a: "No. Each rental gets a whole GPU that no other customer can use while you have it." },
  { q: "Can I run my own model?", a: "Yes. Use any container image, from Docker Hub or your private registry, on any GPU in the list." },
];

export const finalCta = {
  title: "Rent your first AI product",
  sub: "Start with one hour. It is running in about a minute.",
  cta: "Rent a product",
};

export const footer = {
  copyright: "© 2026 Deepsoch AI Private Limited · GPUPod",
  address: "3rd Floor, 40, 14th Main, Sector 7, HSR Layout, Bengaluru 560102, Karnataka, India · GSTIN 29AALCD7580N1ZQ",
  email: "finance@deepsoch.ai",
  phone: "09137950233",
  links: [
    { label: "Terms", href: "/terms" },
    { label: "Privacy", href: "/privacy" },
    { label: "Refund policy", href: "/refund-policy" },
    { label: "Contact", href: "/contact" },
  ],
};
