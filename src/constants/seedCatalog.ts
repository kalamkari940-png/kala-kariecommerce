import founderImage1 from "@/assets/IMG-20260818-WA0022.jpg";
import founderImage2 from "@/assets/IMG-20260818-WA0023.jpg";
import customEditImg from "@/assets/custom-edit-recreation.jpg";
import dailyPeachImg from "@/assets/daily-peach.jpg";
import ethnicMaroonImg from "@/assets/ethnic-maroon.jpg";
import haldiYellowImg from "@/assets/haldi-yellow.jpg";
import festiveEditImg from "@/assets/festive-edit.jpg";
import festivePortraitImg from "@/assets/festive-portrait.jpg";
import sareeBrownImg from "@/assets/saree-brown-studio.jpg";

export const DEFAULT_SETTINGS = {
  brandName: "Kalamkari",
  tagline: "Wear Your Pride",
  announcements: [
    "Complimentary shipping across India on orders above ₹4,999",
    "New Launch — Recreation outfits",
    "Handcrafted with love in Chennai",
    "Flat 5% off on first order — code KALAM5"
  ],
  heroEyebrow: "The Wardrobe Edit · 2026",
  heroTitle: "Grand styles",
  heroTitleEm: "grand",
  heroTitleTail: "moments.",
  heroSubtitle: "From everyday comfort to your favourite moments.",
  founderName: "Kirubavani",
  founderRole: "Founder & Creative Director",
  founderBio: "Hi, I’m Kirubavani, the founder of Kalamkari. What began in 2023 as a small dream slowly grew into something much bigger than I had ever imagined. One order became another, one happy customer became many, and along the way, Kalamkari became more than just a brand — it became a journey built on trust, love and the beautiful people who chose to be a part of it. Today, with 10,000+ orders, every message, every review and every returning customer reminds me of how far we’ve come. A dream may begin with one person, but it grows because people believe in it. And for every person who trusted Kalamkari, chose us, came back to us or simply supported this journey — thank you. You helped turn a little dream into something real. 🤍",
  founderImage: founderImage1,
  founderImageSecondary: founderImage2,
  instagramHandle: "@kalamkari.couture",
  contact: {
    studio: "42, Wallace Garden, Nungambakkam, Chennai 600006",
    phone: "+91 98400 00000",
    whatsapp: "+91 98400 00000",
    email: "hello@kalamkari.in",
    instagram: "@kalamkari.couture"
  }
};

// Products and prices come strictly from the WooCommerce backend.
export const seedProducts: any[] = [];

// Pure visual showcase images for the Best Sellers & Hero image sliders (no prices).
export const bestSellerShowcaseImages = [
  { src: festivePortraitImg, alt: "Kalamkari Festive Kurta" },
  { src: festiveEditImg, alt: "Kalamkari Rose Pink Silk Kurta" },
  { src: ethnicMaroonImg, alt: "Kalamkari Maroon Ethnic Suit" },
  { src: dailyPeachImg, alt: "Kalamkari Everyday Peach Kurta" },
  { src: haldiYellowImg, alt: "Kalamkari Mustard Yellow Kurta" },
  { src: customEditImg, alt: "Kalamkari Cinema Recreation Edit" },
  { src: sareeBrownImg, alt: "Kalamkari Brown Embroidered Saree" }
];

export const seedCategories = [
  { id: 1, name: "Customer Favourites", slug: "customer-favourites", image: { id: 1, src: festiveEditImg } },
  { id: 2, name: "Everyday Elegance", slug: "everyday-elegance", image: { id: 2, src: dailyPeachImg } },
  { id: 3, name: "Cinema Recreations", slug: "cinema-recreations", image: { id: 3, src: customEditImg } },
  { id: 4, name: "Under 990", slug: "under-990", image: { id: 4, src: haldiYellowImg } }
];

export const seedOccasions = [
  { name: "Dailywear", image: dailyPeachImg },
  { name: "Ethnic Wear", image: ethnicMaroonImg },
  { name: "One Piece Outfits", image: haldiYellowImg },
  { name: "Sarees", image: sareeBrownImg },
  { name: "Recreations", image: customEditImg },
  { name: "Customised Kurtis", image: festiveEditImg }
];

export const seedOrders: any[] = [];
