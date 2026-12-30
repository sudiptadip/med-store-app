export interface FaqItem {
  q: string;
  a: string;
}

export const HOME_FAQ_ITEMS: FaqItem[] = [
  {
    q: "How fast can I put my pharmacy stock online?",
    a: "Right after you register in the form above, your dashboard and private store link open immediately. You can add medicines manually or upload our 10-column Excel template to publish hundreds of items in one go.",
  },
  {
    q: "Will customers see other medical stores on my link?",
    a: "No. There is no public marketplace or store directory. When a customer opens your link (/store/your-shop) or scans your counter QR code, they only see your pharmacy, your pharmacist, and your stock.",
  },
  {
    q: "Do I need to enter my drug licence during sign-up?",
    a: "No, registration only asks for your name, store name, email, and password. You can add your Form 20/21 licence numbers, GSTIN, shop logo, and registered pharmacist details later from Store Settings.",
  },
  {
    q: "Can I hide prices or exact stock quantities from the public?",
    a: "Yes. Inside Store Settings you can toggle public prices (MRP, PTR, PTC) on or off and choose whether visitors see exact quantities or simple labels like In Stock, Low Stock, and Out of Stock.",
  },
  {
    q: "Can my pharmacist or billing staff update stock too?",
    a: "Yes. You can create separate staff accounts with controlled permissions — for example letting staff update quantities without changing store settings or deleting records. Every edit is recorded in the audit log.",
  },
];
