import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Droplets,
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  Shield,
  Menu,
  X,
  Plus,
  Minus,
  Download,
  Printer,
  Search,
  Lock,
  LogOut,
  Truck,
  Store,
  Home as HomeIcon,
  Building2,
  ArrowRight,
  FileSpreadsheet,
  RefreshCw,
  Trash2,
  Calendar,
  Navigation,
  Zap,
  PartyPopper,
  MessageCircle,
  ExternalLink,
  Settings,
  Tag,
  Bookmark
} from 'lucide-react';

// ============================================================================
// 1. CONSTANTS & PRICING MATRIX (20L NORMAL & 15L COOL)
// ============================================================================

const BUSINESS_INFO = {
  nameEn: 'Abhi Mineral Water Plant',
  nameTe: 'అభి వాటర్ ప్లాంట్',
  shortName: 'ABHI',
  contactPerson: 'G. Nagesh',
  phone: '7729083495',
  email: 'abhimineralwaterplant@gmail.com',
  timezone: 'Asia/Kolkata'
};

// Public Google Apps Script Web App endpoint (admin actions remain protected server-side by ADMIN_TOKEN)
const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxaXRgsiN06-eeW5gpfaBJZ20wn6uO4vHBKyz_2RhPZLPFRRYSk4nnh_dFnSbEaPvkUzg/exec';

// Paste your Google Maps Plant Location URL here (or update anytime in Admin -> Settings & Areas)
const DEFAULT_PLANT_MAPS_URL = '';

// Regular per-can prices: Normal Water = 20L, Cool Water = 15L
const REGULAR_PRICE_MATRIX = {
  'Normal Water': {
    'Self-service': 20,
    'Home Delivery': 25
  },
  'Cool Water': {
    'Self-service': 40,
    'Home Delivery': 50
  }
};

const CAN_SIZES = {
  'Normal Water': '20L',
  'Cool Water': '15L'
};

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Out for delivery / In Progress',
  'Delivered / Completed',
  'Cancelled'
];

const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-50 text-[#00589E] border-sky-200',
  'Out for delivery / In Progress': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'Delivered / Completed': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-red-50 text-[#E90303] border-red-200'
};

// Calculate unit price and total based on standard 20L Normal / 15L Cool rates
function calculatePricing(waterType, serviceType, quantity) {
  const unitPrice = REGULAR_PRICE_MATRIX[waterType]?.[serviceType] ?? 0;
  const qty = Math.max(1, parseInt(quantity, 10) || 1);

  return {
    canSize: CAN_SIZES[waterType] || '20L',
    unitPrice,
    quantity: qty,
    total: unitPrice * qty
  };
}

// IST Timezone Helpers (Asia/Kolkata)
function getISTClock() {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(now);

    const get = (t) => parts.find((p) => p.type === t)?.value || '00';
    const year = get('year');
    const month = get('month');
    const day = get('day');
    const hour = parseInt(get('hour'), 10);
    const minute = parseInt(get('minute'), 10);

    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(now);

    return {
      dateStr: `${year}-${month}-${day}`,
      formatted,
      hour,
      minute
    };
  } catch {
    const d = new Date();
    return {
      dateStr: d.toISOString().slice(0, 10),
      formatted: d.toLocaleString(),
      hour: d.getHours(),
      minute: d.getMinutes()
    };
  }
}

function getNowIST() {
  return getISTClock().formatted;
}

function getTodayDateIST() {
  return getISTClock().dateStr;
}

function normalizeDisplayDateTime(str) {
  if (!str) return '';
  const s = String(str).trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) {
    try {
      const d = new Date(s);
      if (!isNaN(d.getTime())) {
        return new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        }).format(d);
      }
    } catch {
      // fallback
    }
  }
  return s;
}

function normalizeDisplayDateOnly(dateStr, dateTimeStr) {
  const raw = String(dateStr || dateTimeStr || '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    try {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        const parts = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).formatToParts(d);
        const y = parts.find((p) => p.type === 'year')?.value;
        const m = parts.find((p) => p.type === 'month')?.value;
        const day = parts.find((p) => p.type === 'day')?.value;
        return `${y}-${m}-${day}`;
      }
    } catch {
      // fallback
    }
  }
  return raw.slice(0, 10);
}

const ENGLISH_TEXT_REGEX = /^[A-Za-z0-9\s.,/#'()&:-]*$/;
const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

// ============================================================================
// 2. BILINGUAL DICTIONARY (TELUGU DEFAULT + ENGLISH)
// ============================================================================

const COPY = {
  te: {
    nav: {
      home: 'హోమ్',
      pricing: 'ధరలు',
      order: 'నీరు ఆర్డర్ చేయండి',
      areas: 'డెలివరీ ప్రాంతాలు',
      about: 'మా గురించి',
      contact: 'సంప్రదించండి',
      admin: 'అడ్మిన్'
    },
    hero: {
      badge: '20L Normal Water & 15L Cool Water',
      title: 'అభి మినరల్ వాటర్ ప్లాంట్',
      subtitle:
        'గృహాలు, వ్యాపారాలు మరియు ఫంక్షన్లు / ఈవెంట్ల కోసం 20L Normal Water మరియు 15L Cool Water క్యాన్లు. సెల్ఫ్-సర్వీస్ లేదా హోమ్ డెలివరీ సౌకర్యం.',
      ctaOrder: 'ఇప్పుడే ఆర్డర్ చేయండి',
      ctaPricing: 'ధరలు & ఆఫర్లు చూడండి',
      plantLocationBtn: 'ప్లాంట్ లొకేషన్ (Maps)',
      bulkBanner:
        'రోజువారీ ఆర్డర్లలో Normal Water (20L) 2 క్యాన్ల కంటే ఎక్కువ (3+) లేదా Cool Water (15L) 2 లేదా అంతకంటే ఎక్కువ (2+) క్యాన్లకు తగ్గింపు ధర! ఫంక్షన్లు & ఎమర్జెన్సీ డెలివరీ ఎప్పుడైనా కలదు.'
    },
    highlights: [
      {
        title: '20L Normal & 15L Cool',
        desc: 'Normal Water 20L క్యాన్లు మరియు Cool Water 15L క్యాన్లలో లభిస్తాయి.'
      },
      {
        title: 'గృహాలు, వ్యాపారాలు & ఫంక్షన్లు',
        desc: 'ఇంటి అవసరాలకు, షాపులు/ఆఫీసులకు మరియు ఫంక్షన్లు / ఈవెంట్లకు సరఫరా.'
      },
      {
        title: 'రోజువారీ క్యాన్లపై తగ్గింపు',
        desc: 'రోజువారీ ఆర్డర్లలో Normal Water 3+ క్యాన్లు లేదా Cool Water 2+ క్యాన్లకు తగ్గింపు ధర (Less price) ఉంటుంది.'
      },
      {
        title: 'ఎమర్జెన్సీ & బల్క్ ఎప్పుడైనా',
        desc: 'సాధారణ డెలివరీ ఉదయం 8:00 – 12:00. ఎమర్జెన్సీ & ఫంక్షన్ ఆర్డర్లు ఎప్పుడైనా అందుబాటులో ఉంటాయి.'
      }
    ],
    pricing: {
      heading: 'వాటర్ క్యాన్ ధరలు',
      subheading: 'Normal Water (20L) మరియు Cool Water (15L) స్పష్టమైన ధరలు.',
      orderThis: 'ఈ ఆప్షన్ ఆర్డర్ చేయండి',
      discountNoteTitle: 'రోజువారీ తగ్గింపు & ఫంక్షన్ / బల్క్ ధరలు',
      discountNoteBody:
        'రోజువారీ ఆర్డర్లలో తగ్గింపు ధర (Less price): Normal Water (20L) 2 క్యాన్ల కంటే ఎక్కువ (3+) మరియు Cool Water (15L) 2 లేదా అంతకంటే ఎక్కువ (2+) క్యాన్లకు తగ్గింపు వర్తిస్తుంది. ఫంక్షన్లు & ఈవెంట్లకు కూడా డెలివరీ కలదు.'
    },
    order: {
      heading: 'వాటర్ క్యాన్ ఆర్డర్ చేయండి',
      subheading: 'ఒక నిమిషంలోపు సులభంగా ఆర్డర్ చేయండి. ఫారమ్ వివరాలను ఇంగ్లీష్‌లో మాత్రమే నమోదు చేయండి.',
      englishNotice: 'దయచేసి పేరు, ఫోన్, చిరునామా వివరాలను English అక్షరాలు మరియు అంకెలలో మాత్రమే టైప్ చేయండి.',
      bulkNotice:
        'రోజువారీ తగ్గింపు (Less price): Normal Water (20L) 3+ క్యాన్లు లేదా Cool Water (15L) 2+ క్యాన్లకు తగ్గింపు ధర! ఫంక్షన్లు & ఎమర్జెన్సీ ఆర్డర్లు ఎప్పుడైనా అందుబాటులో ఉంటాయి.',
      summaryDiscountHint:
        'రోజువారీ ఆర్డర్లలో Normal (20L) 3+ లేదా Cool (15L) 2+ క్యాన్లకు తగ్గింపు ధర వర్తిస్తుంది — ఓనర్ ధృవీకరిస్తారు.',
      repeatBannerTitle: 'పాత ఆర్డర్‌ను ఒక్క క్లిక్‌తో మళ్లీ ఆర్డర్ చేయండి',
      repeatBannerBtn: 'మళ్లీ ఆర్డర్ చేయండి',
      savedAddressesLabel: 'సేవ్ చేసిన చిరునామాలు (ఒక్క ట్యాప్‌తో ఎంచుకోండి)',
      newAddressBtn: '+ కొత్త చిరునామా',
      addressLabelTitle: 'చిరునామా పేరు (ఉదా: Home, Shop, Function Hall)',
      shareGpsBtn: 'ఖచ్చితమైన డెలివరీ లొకేషన్ షేర్ చేయండి (GPS)',
      sharingGps: 'లొకేషన్ తీసుకుంటోంది...',
      gpsAttached: 'GPS లొకేషన్ పిన్ జోడించబడింది ✓',
      customerName: 'కస్టమర్ పేరు (English-only)',
      phone: 'ఫోన్ నంబర్ (10 అంకెలు)',
      customerType: 'కస్టమర్ రకం',
      businessName: 'వ్యాపారం / ఫంక్షన్ పేరు (English-only)',
      canSize: 'క్యాన్ పరిమాణం',
      waterType: 'నీటి రకం',
      serviceType: 'సేవా రకం',
      quantity: 'క్యాన్ల సంఖ్య',
      address: 'పూర్తి చిరునామా (English-only)',
      locality: 'ప్రాంతం / ఏరియా (English-only)',
      deliverySlotLabel: 'డెలివరీ సమయం (ఉదయం 8:00 AM – 12:00 PM)',
      cutoffPassedNote:
        'ఉదయం 8:00 AM దాటినందున ఈరోజు సాధారణ డెలివరీ సమయం ముగిసింది — రేపు ఉదయం (8:00 AM – 12:00 PM) ఎంపిక చేయబడింది.',
      emergencyToggleLabel: 'ఎమర్జెన్సీ / బల్క్ / ఫంక్షన్ ఆర్డర్ (ఎప్పుడైనా డెలివరీ)',
      emergencyToggleHint:
        'అత్యవసర లేదా ఫంక్షన్ / బల్క్ ఆర్డర్ల కోసం ఎప్పుడైనా ఆర్డర్ చేయవచ్చు లేదా నేరుగా 7729083495 కు కాల్ చేయండి.',
      customTimeLabel: 'అవసరమైన సమయం (English-only)',
      paymentMethod: 'చెల్లింపు విధానం',
      instructions: 'అదనపు సూచనలు (ఐచ్ఛికం, English-only)',
      summaryTitle: 'ఆర్డర్ సారాంశం',
      unitPrice: 'యూనిట్ ధర',
      totalAmount: 'మొత్తం ధర',
      reviewBtn: 'ఆర్డర్ సమీక్షించండి',
      submitBtn: 'ఆర్డర్ పంపండి',
      submitting: 'ఆర్డర్ సేవ్ అవుతోంది...',
      editBtn: 'మార్చండి',
      confirmBoxTitle: 'ఆర్డర్ పంపే ముందు వివరాలను సరిచూసుకోండి',
      pendingNotice:
        'మీ ఆర్డర్ Pending స్థితిలో నమోదవుతుంది. ఓనర్ ధృవీకరించిన తర్వాతే డెలివరీ ఖరారవుతుంది.',
      successTitle: 'ఆర్డర్ విజయవంతంగా నమోదైంది!',
      successDesc:
        'మీ ఆర్డర్ Pending స్థితిలో సేవ్ చేయబడింది. ఓనర్ త్వరలోనే మీ ఆర్డర్ మరియు డెలివరీ సమయాన్ని ధృవీకరిస్తారు.',
      orderIdLabel: 'ఆర్డర్ ఐడి',
      newOrderBtn: 'మరో ఆర్డర్ చేయండి',
      errors: {
        nameRequired: 'దయచేసి కస్టమర్ పేరును English లో నమోదు చేయండి.',
        englishOnly: 'దయచేసి English అక్షరాలు మరియు అంకెలు మాత్రమే ఉపయోగించండి.',
        phoneInvalid: 'దయచేసి సరైన 10 అంకెల భారతీయ ఫోన్ నంబర్ నమోదు చేయండి.',
        businessRequired: 'Business ఎంచుకున్నందున వ్యాపారం పేరును English లో నమోదు చేయండి.',
        qtyInvalid: 'క్యాన్ల సంఖ్య కనీసం 1 అయి ఉండాలి.',
        addressRequired: 'Home Delivery కోసం చిరునామాను English లో నమోదు చేయండి.',
        localityRequired: 'Home Delivery కోసం ప్రాంతాన్ని (Locality) English లో నమోదు చేయండి.',
        timeRequired: 'దయచేసి డెలివరీ సమయాన్ని ఎంచుకోండి.',
        submitFailed: 'ఆర్డర్ సేవ్ చేయడంలో సమస్య వచ్చింది. దయచేసి మళ్లీ ప్రయత్నించండి లేదా ఫోన్ చేయండి.'
      }
    },
    areas: {
      heading: 'డెలివరీ ప్రాంతాలు',
      subheading: 'ప్రస్తుతం Home Delivery అందుబాటులో ఉన్న ప్రాంతాల జాబితా.',
      emptyTitle: 'డెలివరీ ప్రాంతాల జాబితా ఇంకా అప్‌డేట్ చేయబడలేదు',
      emptyDesc:
        'మీ ప్రాంతానికి Home Delivery అందుబాటులో ఉందో లేదో తెలుసుకోవడానికి దయచేసి నేరుగా ఫోన్ చేయండి.',
      callNow: 'ఇప్పుడే కాల్ చేయండి'
    },
    about: {
      heading: 'మా గురించి',
      p1: 'అభి మినరల్ వాటర్ ప్లాంట్ (ABHI) గృహాలు, వ్యాపారాలు మరియు ఫంక్షన్లు / ఈవెంట్ల కోసం 20L Normal Water మరియు 15L Cool Water క్యాన్లను అందిస్తుంది.',
      p2: 'కస్టమర్లు Self-service ద్వారా ప్లాంట్ వద్ద తీసుకోవచ్చు లేదా Home Delivery కోసం ఆర్డర్ చేయవచ్చు. రోజువారీ ఆర్డర్లలో Normal Water 3+ క్యాన్లు లేదా Cool Water 2+ క్యాన్లకు తగ్గింపు ధర (Less price) ఉంటుంది.',
      p3: 'చెల్లింపులు Cash మరియు UPI ద్వారా స్వీకరించబడతాయి. సాధారణ డెలివరీ ఉదయం 8:00 AM నుండి 12:00 PM వరకు ఉంటుంది; ఎమర్జెన్సీ మరియు బల్క్ ఆర్డర్లు ఎప్పుడైనా అందుబాటులో ఉంటాయి.',
      contactCardTitle: 'సంప్రదింపు వివరాలు',
      contactPersonLabel: 'సంప్రదింపు వ్యక్తి'
    },
    contact: {
      heading: 'మమ్మల్ని సంప్రదించండి',
      subheading: 'ఆర్డర్లు, ఫంక్షన్ బుకింగ్‌లు లేదా ఎమర్జెన్సీ డెలివరీ కోసం మాతో నేరుగా మాట్లాడండి.',
      phoneLabel: 'ఫోన్ నంబర్',
      emailLabel: 'ఇమెయిల్',
      personLabel: 'సంప్రదింపు వ్యక్తి',
      callBtn: 'కాల్ చేయండి',
      emailBtn: 'ఇమెయిల్ పంపండి',
      orderCta: 'ఆన్‌లైన్‌లో ఆర్డర్ చేయండి'
    },
    footer: {
      rights: 'Abhi Mineral Water Plant. అన్ని హక్కులు ప్రత్యేకించబడినవి.',
      quickLinks: 'త్వరిత లింక్‌లు',
      contactTitle: 'సంప్రదించండి'
    }
  },
  en: {
    nav: {
      home: 'Home',
      pricing: 'Products & Pricing',
      order: 'Order Water',
      areas: 'Delivery Areas',
      about: 'About Us',
      contact: 'Contact Us',
      admin: 'Admin'
    },
    hero: {
      badge: '20L Normal Water & 15L Cool Water',
      title: 'Abhi Mineral Water Plant',
      subtitle:
        '20-litre Normal Water and 15-litre Cool Water cans for households, local businesses, and functions/events. Available for Self-service and Home Delivery.',
      ctaOrder: 'Order Water Now',
      ctaPricing: 'View Pricing & Offers',
      plantLocationBtn: 'Plant Location (Maps)',
      bulkBanner:
        'Daily Discount (Less Price): 3+ Normal Water (20L) cans or 2+ Cool Water (15L) cans! Functions & Events deliverable + Emergency/Bulk anytime.'
    },
    highlights: [
      {
        title: '20L Normal & 15L Cool',
        desc: 'Normal Water in 20L cans and Cool Water in 15L cans.'
      },
      {
        title: 'Homes, Businesses & Functions',
        desc: 'Serving residential homes, local businesses, and functions/events.'
      },
      {
        title: 'Daily Multi-Can Discount',
        desc: 'Less price on daily orders: more than 2 cans (3+) for Normal (20L) & 2+ cans for Cool (15L).'
      },
      {
        title: 'Emergency & Bulk Anytime',
        desc: 'Daily delivery 8:00 AM – 12:00 PM. Emergency & bulk orders available anytime.'
      }
    ],
    pricing: {
      heading: 'Water Can Pricing',
      subheading: 'Clear pricing for 20L Normal Water and 15L Cool Water cans.',
      orderThis: 'Order This Option',
      discountNoteTitle: 'Daily Multi-Can Discount & Functions / Bulk',
      discountNoteBody:
        'Less price (discount) on daily orders: more than 2 cans (3+) for Normal Water (20L), and 2 or more cans (2+) for Cool Water (15L). Functions & Events are also deliverable.'
    },
    order: {
      heading: 'Order Water Cans',
      subheading: 'Quick guest ordering in under a minute. Please enter form details in English only.',
      englishNotice: 'Please type name, phone, address, and instructions using English letters and standard digits only.',
      bulkNotice:
        'Daily Discount (Less Price): 3+ Normal Water (20L) cans or 2+ Cool Water (15L) cans! Functions & Events deliverable + Emergency/Bulk anytime.',
      summaryDiscountHint:
        'Less price applies on daily orders of 3+ Normal (20L) or 2+ Cool (15L) cans — confirmed by owner.',
      repeatBannerTitle: 'Reorder your usual cans in 1 tap',
      repeatBannerBtn: 'Repeat Last Order',
      savedAddressesLabel: 'Saved Addresses (Tap to auto-fill)',
      newAddressBtn: '+ New Address',
      addressLabelTitle: 'Address Label (e.g. Home, Shop, Function Hall)',
      shareGpsBtn: 'Share Exact Delivery Location (GPS)',
      sharingGps: 'Getting GPS pin...',
      gpsAttached: 'Exact GPS Pin Attached ✓',
      customerName: 'Customer Name (English-only)',
      phone: 'Phone Number (10-digit Indian)',
      customerType: 'Customer Type',
      businessName: 'Business / Event Name (English-only)',
      canSize: 'Can Size',
      waterType: 'Water Type',
      serviceType: 'Service Type',
      quantity: 'Quantity (cans)',
      address: 'Delivery Address (English-only)',
      locality: 'Locality / Area (English-only)',
      deliverySlotLabel: 'Delivery Slot (Morning 8:00 AM – 12:00 PM)',
      cutoffPassedNote:
        '8:00 AM cutoff passed for today’s morning delivery — Tomorrow (8:00 AM – 12:00 PM) is selected.',
      emergencyToggleLabel: 'Emergency / Bulk / Function Order (Anytime Delivery)',
      emergencyToggleHint:
        'Need urgent or bulk/event delivery anytime? Toggle this on or call 7729083495 directly.',
      customTimeLabel: 'Needed Delivery Time (English-only)',
      paymentMethod: 'Payment Method',
      instructions: 'Additional Instructions (Optional, English-only)',
      summaryTitle: 'Order Summary',
      unitPrice: 'Unit Price',
      totalAmount: 'Total Amount',
      reviewBtn: 'Review Order',
      submitBtn: 'Submit Order',
      submitting: 'Saving Order...',
      editBtn: 'Edit Details',
      confirmBoxTitle: 'Review your order before submitting',
      pendingNotice:
        'New orders begin as Pending. Delivery is not confirmed until the owner confirms.',
      successTitle: 'Order Received Successfully!',
      successDesc:
        'Your order has been saved with Pending status. The owner will contact you to confirm availability and delivery time.',
      orderIdLabel: 'Order ID',
      newOrderBtn: 'Place Another Order',
      errors: {
        nameRequired: 'Please enter the customer name in English.',
        englishOnly: 'Please use English letters and standard digits only.',
        phoneInvalid: 'Please enter a valid 10-digit Indian mobile number.',
        businessRequired: 'Please enter the business name in English.',
        qtyInvalid: 'Quantity must be a positive whole number (at least 1).',
        addressRequired: 'Please enter the delivery address in English.',
        localityRequired: 'Please enter the locality in English.',
        timeRequired: 'Please select or enter a delivery time.',
        submitFailed: 'Could not save order. Please try again or call us directly.'
      }
    },
    areas: {
      heading: 'Delivery Areas',
      subheading: 'Owner-maintained list of areas served for Home Delivery.',
      emptyTitle: 'Delivery area list has not been published yet',
      emptyDesc:
        'Please call us directly to check if Home Delivery is available in your locality.',
      callNow: 'Call Now'
    },
    about: {
      heading: 'About Us',
      p1: 'Abhi Mineral Water Plant (ABHI) supplies 20-litre Normal Water and 15-litre Cool Water cans for households, local businesses, and functions/events.',
      p2: 'Customers can choose Self-service pickup at the plant or request Home Delivery. Less price (discount) applies on daily orders of more than 2 cans (3+) for Normal Water and 2 or more cans (2+) for Cool Water.',
      p3: 'We accept Cash and UPI payments. Regular morning delivery runs from 8:00 AM to 12:00 PM, while emergency and bulk orders are available anytime.',
      contactCardTitle: 'Business Contact',
      contactPersonLabel: 'Contact Person'
    },
    contact: {
      heading: 'Contact Us',
      subheading: 'Reach out directly for daily orders, function bookings, or emergency delivery.',
      phoneLabel: 'Phone Number',
      emailLabel: 'Business Email',
      personLabel: 'Contact Person',
      callBtn: 'Call Now',
      emailBtn: 'Send Email',
      orderCta: 'Order Online'
    },
    footer: {
      rights: 'Abhi Mineral Water Plant. All rights reserved.',
      quickLinks: 'Quick Links',
      contactTitle: 'Contact'
    }
  }
};

// ============================================================================
// 3. APPROVED BRAND LOGO LOCKUP (SVG)
// ============================================================================

function AbhiBrandLogo({ variant = 'full', className = '' }) {
  const rays = useMemo(() => {
    const count = 22;
    const cx = 82;
    const cy = 68;
    const list = [];
    for (let i = 0; i < count; i++) {
      const angle = (i * 360) / count;
      const rad = (angle * Math.PI) / 180;
      const radL = ((angle - 6.5) * Math.PI) / 180;
      const radR = ((angle + 6.5) * Math.PI) / 180;
      const rInner = 33;
      const rOuter = i % 2 === 0 ? 55 : 49;
      const x1 = cx + rInner * Math.cos(radL);
      const y1 = cy + rInner * Math.sin(radL);
      const xTip = cx + rOuter * Math.cos(rad);
      const yTip = cy + rOuter * Math.sin(rad);
      const x2 = cx + rInner * Math.cos(radR);
      const y2 = cy + rInner * Math.sin(radR);
      list.push(
        `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${(cx + (rInner + 10) * Math.cos(radL)).toFixed(1)} ${(cy + (rInner + 10) * Math.sin(radL)).toFixed(1)} ${xTip.toFixed(1)} ${yTip.toFixed(1)} Q ${(cx + (rInner + 10) * Math.cos(radR)).toFixed(1)} ${(cy + (rInner + 10) * Math.sin(radR)).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} Z`
      );
    }
    return list;
  }, []);

  if (variant === 'compact') {
    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <svg viewBox="0 0 130 130" className="w-11 h-11 sm:w-12 sm:h-12 shrink-0" aria-label="ABHI Sunburst Om Emblem">
          <defs>
            <radialGradient id="abhiSunCompact" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#FFFDE0" />
              <stop offset="60%" stopColor="#FDF091" />
              <stop offset="100%" stopColor="#F5B800" />
            </radialGradient>
          </defs>
          <g transform="translate(-17, -3)">
            {rays.map((d, idx) => (
              <path key={idx} d={d} fill="#E90303" />
            ))}
            <circle cx="82" cy="68" r="33" fill="url(#abhiSunCompact)" stroke="#EB2D1F" strokeWidth="3" />
            <text x="82" y="81" textAnchor="middle" fill="#C80000" fontSize="42" fontWeight="800" fontFamily="serif">
              ॐ
            </text>
          </g>
        </svg>
        <div className="leading-none">
          <div
            className="text-xl sm:text-2xl font-extrabold tracking-tight"
            style={{ color: '#00387F', fontFamily: "'Noto Sans Telugu', sans-serif" }}
          >
            అభి
          </div>
          <div
            className="text-xs sm:text-sm font-bold -mt-0.5"
            style={{ color: '#E90303', fontFamily: "'Noto Sans Telugu', sans-serif" }}
          >
            వాటర్ ప్లాంట్
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-[460px] mx-auto select-none ${className}`}>
      <svg
        viewBox="0 0 520 245"
        className="w-full h-auto drop-shadow-sm"
        role="img"
        aria-label="అభి వాటర్ ప్లాంట్ - Abhi Mineral Water Plant Logo"
      >
        <defs>
          <radialGradient id="abhiSunGrad" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FFFDE0" />
            <stop offset="55%" stopColor="#FDF091" />
            <stop offset="100%" stopColor="#F5B800" />
          </radialGradient>
          <linearGradient id="abhiBlueText" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#00387F" />
            <stop offset="55%" stopColor="#00589E" />
            <stop offset="100%" stopColor="#1885C8" />
          </linearGradient>
          <linearGradient id="abhiWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00589E" />
            <stop offset="35%" stopColor="#1885C8" />
            <stop offset="70%" stopColor="#46B0EA" />
            <stop offset="100%" stopColor="#1885C8" />
          </linearGradient>
          <linearGradient id="abhiWaveLight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#66C2F2" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#1885C8" stopOpacity="0.95" />
          </linearGradient>
          <filter id="abhiShadow" x="-10%" y="-10%" width="125%" height="125%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#00387F" floodOpacity="0.22" />
          </filter>
        </defs>

        <g>
          {rays.map((d, idx) => (
            <path key={idx} d={d} fill="#E90303" />
          ))}
          <circle cx="82" cy="68" r="33" fill="url(#abhiSunGrad)" stroke="#EB2D1F" strokeWidth="3" />
          <text x="82" y="81" textAnchor="middle" fill="#C80000" fontSize="42" fontWeight="800" fontFamily="serif">
            ॐ
          </text>
        </g>

        <g filter="url(#abhiShadow)">
          <text
            x="325"
            y="116"
            textAnchor="middle"
            fontFamily="'Noto Sans Telugu', sans-serif"
            fontSize="94"
            fontWeight="900"
            fill="url(#abhiBlueText)"
            stroke="#FFFFFF"
            strokeWidth="8"
            paintOrder="stroke fill"
            letterSpacing="2"
          >
            అభి
          </text>
        </g>

        <path d="M 0 185 Q 55 158 110 198 T 265 204 T 420 195 T 520 175 L 520 245 L 0 245 Z" fill="url(#abhiWaveLight)" />
        <path d="M 0 202 Q 80 180 165 212 T 345 210 T 520 192 L 520 245 L 0 245 Z" fill="url(#abhiWaveGrad)" opacity="0.9" />
        <path d="M 12 195 Q 95 218 190 205 T 390 218 T 512 196" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />

        <g fill="#46B0EA" stroke="#00589E" strokeWidth="1.2">
          <path d="M 32 162 C 25 148 16 135 22 126 C 28 122 36 136 32 162 Z" />
          <circle cx="48" cy="146" r="5" />
          <circle cx="62" cy="166" r="3.5" />
          <circle cx="22" cy="176" r="4" />
          <path d="M 488 158 C 495 142 505 128 498 119 C 491 116 483 132 488 158 Z" />
          <circle cx="472" cy="144" r="5" />
          <circle cx="460" cy="165" r="3.5" />
          <circle cx="502" cy="172" r="4" />
        </g>

        <g fill="#FFFFFF" opacity="0.55">
          <circle cx="74" cy="226" r="4" />
          <circle cx="122" cy="218" r="3" />
          <circle cx="195" cy="228" r="4.5" />
          <circle cx="282" cy="224" r="3.5" />
          <circle cx="368" cy="222" r="5" />
          <circle cx="432" cy="228" r="3.5" />
        </g>

        <g filter="url(#abhiShadow)">
          <text
            x="275"
            y="188"
            textAnchor="middle"
            fontFamily="'Noto Sans Telugu', sans-serif"
            fontSize="44"
            fontWeight="900"
            fill="#E90303"
            stroke="#FFFFFF"
            strokeWidth="7"
            paintOrder="stroke fill"
          >
            వాటర్ ప్లాంట్
          </text>
        </g>
      </svg>
    </div>
  );
}

// ============================================================================
// 4. MAIN APPLICATION COMPONENT (WITH BROWSER BACK-BUTTON GUARD)
// ============================================================================

export default function App() {
  const [lang, setLang] = useState('te');
  const [activePage, setActivePage] = useState('home');
  const [orderStep, setOrderStep] = useState('form'); // 'form' | 'review' | 'success'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [orderPreset, setOrderPreset] = useState({
    waterType: 'Normal Water',
    serviceType: 'Home Delivery'
  });

  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('abhi_orders_v3');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [deliveryAreas, setDeliveryAreas] = useState(() => {
    try {
      const saved = localStorage.getItem('abhi_delivery_areas_v3');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [plantMapsUrl, setPlantMapsUrl] = useState(() => {
    try {
      return localStorage.getItem('abhi_plant_maps_url_v3') || DEFAULT_PLANT_MAPS_URL;
    } catch {
      return DEFAULT_PLANT_MAPS_URL;
    }
  });

  const [reportTimeIST, setReportTimeIST] = useState(() => {
    try {
      return localStorage.getItem('abhi_report_time_v3') || '12:00';
    } catch {
      return '12:00';
    }
  });

  const [appsScriptUrl, setAppsScriptUrl] = useState(() => {
    try {
      return localStorage.getItem('abhi_apps_script_url_v3') || DEFAULT_APPS_SCRIPT_URL;
    } catch {
      return DEFAULT_APPS_SCRIPT_URL;
    }
  });

  // ---- PHONE / BROWSER BACK BUTTON FIX (KEEPS USER INSIDE WEBSITE) ----
  const isPoppingHistory = useRef(false);

  useEffect(() => {
    if (!window.history.state || !window.history.state.abhiApp) {
      window.history.replaceState({ abhiApp: true, page: 'home', step: 'form', base: true }, '');
      window.history.pushState({ abhiApp: true, page: 'home', step: 'form' }, '');
    }

    const handlePopState = (event) => {
      isPoppingHistory.current = true;
      setMobileMenuOpen(false);
      const st = event.state;
      if (st && st.abhiApp) {
        setActivePage(st.page || 'home');
        setOrderStep(st.step || 'form');
        if (st.base) {
          window.history.pushState({ abhiApp: true, page: 'home', step: 'form' }, '');
        }
      } else {
        setActivePage('home');
        setOrderStep('form');
        window.history.pushState({ abhiApp: true, page: 'home', step: 'form' }, '');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => {
        isPoppingHistory.current = false;
      }, 50);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (page, nextOrderStep = 'form') => {
    setActivePage(page);
    setOrderStep(nextOrderStep);
    setMobileMenuOpen(false);
    if (!isPoppingHistory.current) {
      window.history.pushState({ abhiApp: true, page, step: nextOrderStep }, '');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const changeOrderStep = (nextStep) => {
    setOrderStep(nextStep);
    if (!isPoppingHistory.current) {
      window.history.pushState({ abhiApp: true, page: 'order', step: nextStep }, '');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sync public config (delivery areas, plant maps URL) from Google Sheets on load
  useEffect(() => {
    if (!appsScriptUrl.trim()) return;
    let cancelled = false;
    fetch(appsScriptUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'getPublicConfig' })
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || !data?.ok || !data.config) return;
        if (Array.isArray(data.config.deliveryAreas)) {
          setDeliveryAreas(data.config.deliveryAreas);
        }
        if (typeof data.config.plantMapsUrl === 'string' && data.config.plantMapsUrl) {
          setPlantMapsUrl(data.config.plantMapsUrl);
        }
        if (data.config.reportTimeIST) {
          setReportTimeIST(data.config.reportTimeIST);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [appsScriptUrl]);

  useEffect(() => {
    try {
      localStorage.setItem('abhi_orders_v3', JSON.stringify(orders));
    } catch {}
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('abhi_delivery_areas_v3', JSON.stringify(deliveryAreas));
    } catch {}
  }, [deliveryAreas]);

  useEffect(() => {
    try {
      localStorage.setItem('abhi_plant_maps_url_v3', plantMapsUrl);
    } catch {}
  }, [plantMapsUrl]);

  useEffect(() => {
    try {
      localStorage.setItem('abhi_report_time_v3', reportTimeIST);
    } catch {}
  }, [reportTimeIST]);

  useEffect(() => {
    try {
      localStorage.setItem('abhi_apps_script_url_v3', appsScriptUrl);
    } catch {}
  }, [appsScriptUrl]);

  const t = COPY[lang];

  const handleOrderWithPreset = (waterType, serviceType) => {
    setOrderPreset({ waterType, serviceType });
    navigate('order', 'form');
  };

  const handleCreateOrder = async (payload) => {
    const calc = calculatePricing(payload.waterType, payload.serviceType, payload.quantity);
    const nowIST = getNowIST();
    const todayIST = getTodayDateIST();

    if (appsScriptUrl.trim()) {
      const response = await fetch(appsScriptUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'createOrder',
          payload
        })
      });
      const data = await response.json();
      if (!data.ok) {
        throw new Error(data.error || 'Server rejected order');
      }
      setOrders((prev) => [data.order, ...prev]);
      return data.order;
    }

    const newOrder = {
      orderId: `ABHI-${todayIST.replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: nowIST,
      createdDate: todayIST,
      customerName: payload.customerName.trim(),
      phone: payload.phone.trim(),
      customerType: payload.customerType,
      businessName:
        payload.customerType === 'Business' || payload.customerType === 'Functions / Events'
          ? payload.businessName.trim()
          : '',
      canSize: calc.canSize,
      waterType: payload.waterType,
      serviceType: payload.serviceType,
      quantity: calc.quantity,
      unitPrice: calc.unitPrice,
      total: calc.total,
      address: payload.serviceType === 'Home Delivery' ? payload.address.trim() : '',
      locality: payload.serviceType === 'Home Delivery' ? payload.locality.trim() : '',
      preferredDeliveryTime:
        payload.serviceType === 'Home Delivery' ? payload.preferredDeliveryTime.trim() : '',
      confirmedDeliveryTime: '',
      paymentMethod: payload.paymentMethod,
      additionalInstructions: payload.additionalInstructions.trim(),
      status: 'Pending',
      lastUpdatedAt: nowIST,
      gpsLink: payload.serviceType === 'Home Delivery' ? payload.gpsLink || '' : '',
      orderMode: payload.isEmergencyOrBulk ? 'Emergency / Bulk' : 'Regular'
    };

    setOrders((prev) => [newOrder, ...prev]);
    return newOrder;
  };

  const navItems = [
    { id: 'home', label: t.nav.home },
    { id: 'pricing', label: t.nav.pricing },
    { id: 'order', label: t.nav.order },
    { id: 'areas', label: t.nav.areas },
    { id: 'about', label: t.nav.about },
    { id: 'contact', label: t.nav.contact }
  ];

  return (
    <div
      className="min-h-screen flex flex-col bg-white text-[#1F2937]"
      style={{
        fontFamily:
          lang === 'te'
            ? "'Noto Sans Telugu', 'Inter', system-ui, sans-serif"
            : "'Inter', 'Noto Sans Telugu', system-ui, sans-serif"
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Telugu:wght@400;500;600;700;800;900&display=swap');
        @media print {
          header, footer, .no-print { display: none !important; }
          body { background: #ffffff !important; }
        }
      `}</style>

      {/* ==================== HEADER ==================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#EAF6FC] shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center text-left focus:outline-none rounded-lg p-1 -ml-1"
            aria-label="Abhi Mineral Water Plant Home"
          >
            <AbhiBrandLogo variant="compact" />
          </button>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  activePage === item.id
                    ? 'bg-[#EAF6FC] text-[#00387F]'
                    : 'text-[#526173] hover:text-[#00589E] hover:bg-[#EAF6FC]/60'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center rounded-full bg-[#EAF6FC] p-1 border border-[#66C2F2]/40"
              role="group"
              aria-label="Language toggle"
            >
              <button
                type="button"
                onClick={() => setLang('te')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  lang === 'te' ? 'bg-[#00589E] text-white shadow-sm' : 'text-[#00387F] hover:text-[#00589E]'
                }`}
              >
                తెలుగు
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  lang === 'en' ? 'bg-[#00589E] text-white shadow-sm' : 'text-[#00387F] hover:text-[#00589E]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('admin')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                activePage === 'admin'
                  ? 'bg-[#00387F] text-white border-[#00387F]'
                  : 'bg-white text-[#00387F] border-[#66C2F2]/60 hover:bg-[#EAF6FC]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              {t.nav.admin}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2.5 rounded-lg text-[#00387F] bg-[#EAF6FC] hover:bg-[#66C2F2]/30"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-[#EAF6FC] px-4 py-3 space-y-1 shadow-lg">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full text-left px-4 py-3 rounded-xl text-base font-semibold transition-colors ${
                  activePage === item.id
                    ? 'bg-[#EAF6FC] text-[#00387F]'
                    : 'text-[#1F2937] hover:bg-[#EAF6FC]/50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigate('admin')}
              className={`w-full text-left px-4 py-3 rounded-xl text-base font-semibold flex items-center gap-2 ${
                activePage === 'admin' ? 'bg-[#00387F] text-white' : 'text-[#00387F] bg-[#EAF6FC]/60'
              }`}
            >
              <Shield className="w-4 h-4" />
              {t.nav.admin}
            </button>
          </div>
        )}
      </header>

      {/* ==================== MAIN PAGE ROUTER ==================== */}
      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage
            t={t}
            navigate={navigate}
            onOrderPreset={handleOrderWithPreset}
            plantMapsUrl={plantMapsUrl}
          />
        )}
        {activePage === 'pricing' && (
          <PricingPage
            t={t}
            onOrderPreset={handleOrderWithPreset}
          />
        )}
        {activePage === 'order' && (
          <OrderPage
            t={t}
            step={orderStep}
            setStep={changeOrderStep}
            preset={orderPreset}
            onSubmitOrder={handleCreateOrder}
            deliveryAreas={deliveryAreas}
            plantMapsUrl={plantMapsUrl}
          />
        )}
        {activePage === 'areas' && (
          <DeliveryAreasPage t={t} areas={deliveryAreas} navigate={navigate} />
        )}
        {activePage === 'about' && <AboutPage t={t} navigate={navigate} />}
        {activePage === 'contact' && (
          <ContactPage t={t} navigate={navigate} plantMapsUrl={plantMapsUrl} />
        )}
        {activePage === 'admin' && (
          <AdminDashboard
            orders={orders}
            setOrders={setOrders}
            deliveryAreas={deliveryAreas}
            setDeliveryAreas={setDeliveryAreas}
            plantMapsUrl={plantMapsUrl}
            setPlantMapsUrl={setPlantMapsUrl}
            reportTimeIST={reportTimeIST}
            setReportTimeIST={setReportTimeIST}
            appsScriptUrl={appsScriptUrl}
            setAppsScriptUrl={setAppsScriptUrl}
          />
        )}
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-[#00387F] text-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="bg-white rounded-2xl p-3 inline-block max-w-[230px]">
              <AbhiBrandLogo variant="full" />
            </div>
            <p className="text-sm text-[#EAF6FC]/90 leading-relaxed">
              {BUSINESS_INFO.nameEn} ({BUSINESS_INFO.nameTe}) — 20L Normal Water &amp; 15L Cool Water cans for Homes, Businesses &amp; Functions.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-[#FDF091] mb-3 text-sm uppercase tracking-wider">
              {t.footer.quickLinks}
            </h3>
            <ul className="space-y-2 text-sm">
              {navItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => navigate(item.id)}
                    className="text-[#EAF6FC] hover:text-white hover:underline"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-[#FDF091] mb-3 text-sm uppercase tracking-wider">
              {t.footer.contactTitle}
            </h3>
            <div className="space-y-2.5 text-sm text-[#EAF6FC]">
              <p className="font-semibold text-white">{BUSINESS_INFO.contactPerson}</p>
              <a href={`tel:${BUSINESS_INFO.phone}`} className="flex items-center gap-2 hover:text-white">
                <Phone className="w-4 h-4 text-[#66C2F2]" />
                <span>{BUSINESS_INFO.phone}</span>
              </a>
              <a href={`mailto:${BUSINESS_INFO.email}`} className="flex items-center gap-2 hover:text-white break-all">
                <Mail className="w-4 h-4 text-[#66C2F2] shrink-0" />
                <span>{BUSINESS_INFO.email}</span>
              </a>
              {plantMapsUrl && (
                <a
                  href={plantMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-1 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#FDF091]" />
                  {t.hero.plantLocationBtn}
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-white/15 py-4 px-4 text-center text-xs text-[#EAF6FC]/80">
          © {new Date().getFullYear()} {t.footer.rights}
        </div>
      </footer>
    </div>
  );
}

// ============================================================================
// 5. HOME PAGE
// ============================================================================

function HomePage({ t, navigate, onOrderPreset, plantMapsUrl }) {
  const pricingOptions = [
    {
      waterType: 'Normal Water',
      canSize: '20L',
      serviceType: 'Self-service',
      price: 20
    },
    {
      waterType: 'Normal Water',
      canSize: '20L',
      serviceType: 'Home Delivery',
      price: 25
    },
    {
      waterType: 'Cool Water',
      canSize: '15L',
      serviceType: 'Self-service',
      price: 40
    },
    {
      waterType: 'Cool Water',
      canSize: '15L',
      serviceType: 'Home Delivery',
      price: 50
    }
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#EAF6FC] via-[#EAF6FC]/60 to-white border-b border-[#EAF6FC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-md border border-[#66C2F2]/30">
            <AbhiBrandLogo variant="full" />
          </div>

          <div className="space-y-5 text-center lg:text-left">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold bg-[#FDF091] text-[#00387F] border border-[#EB2D1F]/20">
              <Droplets className="w-4 h-4 text-[#00589E]" />
              {t.hero.badge}
            </span>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#00387F] leading-tight">
              {t.hero.title}
            </h1>

            <p className="text-base sm:text-lg text-[#526173] leading-relaxed">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('order')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold text-base shadow-md transition-colors"
              >
                {t.hero.ctaOrder}
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('pricing')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#EAF6FC] text-[#00387F] font-bold text-base border-2 border-[#1885C8]/40 transition-colors"
              >
                {t.hero.ctaPricing}
              </button>
              {plantMapsUrl && (
                <a
                  href={plantMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#EAF6FC] hover:bg-[#66C2F2]/30 text-[#00387F] font-bold text-sm border border-[#66C2F2]/50 transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#E90303]" />
                  {t.hero.plantLocationBtn}
                </a>
              )}
            </div>

            {/* Daily Discount, Functions & Emergency Anytime Banner */}
            <div className="flex items-start gap-2.5 text-left text-xs sm:text-sm text-[#00387F] bg-[#EAF6FC] px-4 py-3 rounded-2xl border border-[#66C2F2]/50">
              <Tag className="w-5 h-5 text-[#E90303] shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{t.hero.bulkBanner}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Service Highlights */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {t.highlights.map((item, idx) => (
            <div
              key={idx}
              className="bg-[#EAF6FC]/60 rounded-2xl p-5 border border-[#66C2F2]/30 space-y-2"
            >
              <div className="w-10 h-10 rounded-xl bg-[#00589E] text-white flex items-center justify-center">
                {idx === 0 && <Droplets className="w-5 h-5" />}
                {idx === 1 && <Building2 className="w-5 h-5" />}
                {idx === 2 && <Tag className="w-5 h-5" />}
                {idx === 3 && <Zap className="w-5 h-5" />}
              </div>
              <h2 className="font-bold text-[#00387F] text-base">{item.title}</h2>
              <p className="text-sm text-[#526173] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="bg-[#EAF6FC]/50 border-y border-[#66C2F2]/25 py-10 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#00387F]">
              {t.pricing.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#526173]">{t.pricing.subheading}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {pricingOptions.map((opt) => (
              <div
                key={`${opt.waterType}-${opt.serviceType}`}
                className="bg-white rounded-2xl p-5 border border-[#66C2F2]/40 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-[#EAF6FC] text-[#00589E]">
                      {opt.canSize} can
                    </span>
                    {opt.serviceType === 'Home Delivery' ? (
                      <Truck className="w-5 h-5 text-[#1885C8]" />
                    ) : (
                      <Store className="w-5 h-5 text-[#1885C8]" />
                    )}
                  </div>
                  <h3 className="text-lg font-extrabold text-[#00387F]">{opt.waterType}</h3>
                  <p className="text-sm font-semibold text-[#526173]">{opt.serviceType}</p>
                </div>

                <div className="pt-2 border-t border-[#EAF6FC] space-y-3">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-[#00589E]">₹{opt.price}</span>
                    <span className="text-xs text-[#526173] font-medium">/ {opt.canSize} can</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOrderPreset(opt.waterType, opt.serviceType)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white text-sm font-bold transition-colors"
                  >
                    {t.pricing.orderThis}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Contact Bar */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10">
        <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1885C8]">
              {BUSINESS_INFO.contactPerson}
            </p>
            <h3 className="text-xl font-extrabold text-[#00387F]">{BUSINESS_INFO.phone}</h3>
            <p className="text-sm text-[#526173]">{BUSINESS_INFO.email}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={`tel:${BUSINESS_INFO.phone}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#EAF6FC] hover:bg-[#66C2F2]/30 text-[#00387F] font-bold text-sm"
            >
              <Phone className="w-4 h-4 text-[#00589E]" />
              {t.contact.callBtn}
            </a>
            {plantMapsUrl && (
              <a
                href={plantMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#EAF6FC] hover:bg-[#66C2F2]/30 text-[#00387F] font-bold text-sm"
              >
                <MapPin className="w-4 h-4 text-[#E90303]" />
                {t.hero.plantLocationBtn}
              </a>
            )}
            <button
              type="button"
              onClick={() => navigate('order')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold text-sm"
            >
              {t.hero.ctaOrder}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// 6. PRODUCTS & PRICING PAGE
// ============================================================================

function PricingPage({ t, onOrderPreset }) {
  const rows = [
    {
      waterType: 'Normal Water',
      canSize: '20L',
      serviceType: 'Self-service',
      price: 20
    },
    {
      waterType: 'Normal Water',
      canSize: '20L',
      serviceType: 'Home Delivery',
      price: 25
    },
    {
      waterType: 'Cool Water',
      canSize: '15L',
      serviceType: 'Self-service',
      price: 40
    },
    {
      waterType: 'Cool Water',
      canSize: '15L',
      serviceType: 'Home Delivery',
      price: 50
    }
  ];

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-[#EAF6FC] text-[#00589E] text-xs font-bold">
          20L Normal Water &amp; 15L Cool Water
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#00387F]">{t.pricing.heading}</h1>
        <p className="text-sm sm:text-base text-[#526173]">{t.pricing.subheading}</p>
      </div>

      <div className="bg-white rounded-2xl border border-[#66C2F2]/40 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#EAF6FC] text-[#00387F] text-xs sm:text-sm uppercase">
                <th className="py-4 px-5 font-bold">Water &amp; Can Size</th>
                <th className="py-4 px-5 font-bold">Service Type</th>
                <th className="py-4 px-5 font-bold">Price / Can</th>
                <th className="py-4 px-5 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF6FC] text-sm sm:text-base">
              {rows.map((r) => (
                <tr key={`${r.waterType}-${r.serviceType}`} className="hover:bg-[#EAF6FC]/30">
                  <td className="py-4 px-5">
                    <span className="font-bold text-[#00387F] block">{r.waterType}</span>
                    <span className="text-xs font-semibold text-[#1885C8]">{r.canSize} can</span>
                  </td>
                  <td className="py-4 px-5 text-[#526173] font-medium">{r.serviceType}</td>
                  <td className="py-4 px-5 font-extrabold text-[#00589E] text-lg">₹{r.price}</td>
                  <td className="py-4 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onOrderPreset(r.waterType, r.serviceType)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white text-xs sm:text-sm font-bold"
                    >
                      {t.pricing.orderThis}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily Discount, Functions & Bulk Info */}
      <div className="bg-[#EAF6FC] rounded-2xl p-5 border border-[#66C2F2]/50 flex items-start gap-3">
        <Tag className="w-6 h-6 text-[#E90303] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="font-extrabold text-[#00387F] text-sm sm:text-base">
            {t.pricing.discountNoteTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#1F2937] leading-relaxed">
            {t.pricing.discountNoteBody}
          </p>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 7. ORDER WATER PAGE (SAVED ADDRESSES, GPS PIN, 8 AM CUTOFF, BULK & EMERGENCY)
// ============================================================================

function OrderPage({
  t,
  step,
  setStep,
  preset,
  onSubmitOrder,
  deliveryAreas,
  plantMapsUrl
}) {
  const istClock = getISTClock();
  const isAfter8AM = istClock.hour >= 8;
  const defaultMorningSlot = isAfter8AM
    ? 'Tomorrow (8:00 AM - 12:00 PM)'
    : 'Today (8:00 AM - 12:00 PM)';

  const [savedProfile] = useState(() => {
    try {
      const raw = localStorage.getItem('abhi_customer_profile_v3');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [savedAddresses, setSavedAddresses] = useState(() => {
    try {
      const raw = localStorage.getItem('abhi_saved_addresses_v3');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [lastOrder] = useState(() => {
    try {
      const raw = localStorage.getItem('abhi_last_order_v3');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const firstAddr = savedAddresses[0] || null;

  const [form, setForm] = useState({
    customerName: savedProfile?.customerName || '',
    phone: savedProfile?.phone || '',
    customerType: savedProfile?.customerType || 'Household',
    businessName: savedProfile?.businessName || '',
    waterType: preset.waterType || 'Normal Water',
    serviceType: preset.serviceType || 'Home Delivery',
    quantity: 1,
    addressLabel: firstAddr?.label || 'Home',
    address: firstAddr?.address || '',
    locality: firstAddr?.locality || '',
    gpsLink: firstAddr?.gpsLink || '',
    preferredDeliveryTime: defaultMorningSlot,
    isEmergencyOrBulk: false,
    customDeliveryTime: '',
    paymentMethod: savedProfile?.paymentMethod || 'Cash',
    additionalInstructions: ''
  });

  const [selectedAddressId, setSelectedAddressId] = useState(firstAddr?.id || 'new');
  const [gettingGps, setGettingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      waterType: preset.waterType || prev.waterType,
      serviceType: preset.serviceType || prev.serviceType
    }));
  }, [preset]);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  const pricing = calculatePricing(form.waterType, form.serviceType, form.quantity);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSelectSavedAddress = (addrObj) => {
    setSelectedAddressId(addrObj.id);
    setForm((prev) => ({
      ...prev,
      addressLabel: addrObj.label || 'Home',
      address: addrObj.address || '',
      locality: addrObj.locality || '',
      gpsLink: addrObj.gpsLink || ''
    }));
    setGpsError('');
  };

  const handleStartNewAddress = () => {
    setSelectedAddressId('new');
    setForm((prev) => ({
      ...prev,
      addressLabel: prev.customerType === 'Business' ? 'Shop' : 'Home',
      address: '',
      locality: '',
      gpsLink: ''
    }));
    setGpsError('');
  };

  const handleDeleteSavedAddress = (id, e) => {
    e.stopPropagation();
    const updated = savedAddresses.filter((a) => a.id !== id);
    setSavedAddresses(updated);
    try {
      localStorage.setItem('abhi_saved_addresses_v3', JSON.stringify(updated));
    } catch {}
    if (selectedAddressId === id) {
      handleStartNewAddress();
    }
  };

  const handleRepeatLastOrder = () => {
    if (!lastOrder) return;
    setForm((prev) => ({
      ...prev,
      waterType: lastOrder.waterType || prev.waterType,
      serviceType: lastOrder.serviceType || prev.serviceType,
      quantity: lastOrder.quantity || 1,
      paymentMethod: lastOrder.paymentMethod || prev.paymentMethod,
      address: lastOrder.address || prev.address,
      locality: lastOrder.locality || prev.locality,
      gpsLink: lastOrder.gpsLink || prev.gpsLink,
      preferredDeliveryTime: defaultMorningSlot,
      isEmergencyOrBulk: false
    }));
  };

  const handleShareGpsLocation = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('GPS is not supported on this browser. Please type your address above.');
      return;
    }
    setGettingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const link = `https://maps.google.com/?q=${lat},${lng}`;
        updateField('gpsLink', link);
        setGettingGps(false);
      },
      () => {
        setGettingGps(false);
        setGpsError('Location permission blocked. Please allow location or type your landmark above.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const resolvedDeliveryTime = form.isEmergencyOrBulk
    ? form.customDeliveryTime.trim() || 'Emergency / Bulk - Today Anytime'
    : form.preferredDeliveryTime;

  const validateForm = () => {
    const e = {};
    if (!form.customerName.trim()) {
      e.customerName = t.order.errors.nameRequired;
    } else if (!ENGLISH_TEXT_REGEX.test(form.customerName)) {
      e.customerName = t.order.errors.englishOnly;
    }

    const cleanPhone = form.phone.replace(/\D/g, '');
    if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
      e.phone = t.order.errors.phoneInvalid;
    }

    if (form.customerType === 'Business') {
      if (!form.businessName.trim()) {
        e.businessName = t.order.errors.businessRequired;
      } else if (!ENGLISH_TEXT_REGEX.test(form.businessName)) {
        e.businessName = t.order.errors.englishOnly;
      }
    } else if (form.businessName && !ENGLISH_TEXT_REGEX.test(form.businessName)) {
      e.businessName = t.order.errors.englishOnly;
    }

    const qty = parseInt(form.quantity, 10);
    if (!Number.isInteger(qty) || qty < 1) {
      e.quantity = t.order.errors.qtyInvalid;
    }

    if (form.serviceType === 'Home Delivery') {
      if (!form.address.trim()) {
        e.address = t.order.errors.addressRequired;
      } else if (!ENGLISH_TEXT_REGEX.test(form.address)) {
        e.address = t.order.errors.englishOnly;
      }

      if (!form.locality.trim()) {
        e.locality = t.order.errors.localityRequired;
      } else if (!ENGLISH_TEXT_REGEX.test(form.locality)) {
        e.locality = t.order.errors.englishOnly;
      }

      if (!resolvedDeliveryTime) {
        e.preferredDeliveryTime = t.order.errors.timeRequired;
      }
    }

    if (form.additionalInstructions && !ENGLISH_TEXT_REGEX.test(form.additionalInstructions)) {
      e.additionalInstructions = t.order.errors.englishOnly;
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleReview = (e) => {
    e.preventDefault();
    setSubmitError('');
    if (validateForm()) {
      setStep('review');
    }
  };

  const handleFinalSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const cleanPhone = form.phone.replace(/\D/g, '');
      const saved = await onSubmitOrder({
        ...form,
        phone: cleanPhone,
        quantity: parseInt(form.quantity, 10),
        preferredDeliveryTime: resolvedDeliveryTime
      });

      try {
        localStorage.setItem(
          'abhi_customer_profile_v3',
          JSON.stringify({
            customerName: form.customerName.trim(),
            phone: cleanPhone,
            customerType: form.customerType,
            businessName: form.businessName.trim(),
            paymentMethod: form.paymentMethod
          })
        );

        localStorage.setItem(
          'abhi_last_order_v3',
          JSON.stringify({
            waterType: form.waterType,
            serviceType: form.serviceType,
            quantity: parseInt(form.quantity, 10),
            paymentMethod: form.paymentMethod,
            address: form.address.trim(),
            locality: form.locality.trim(),
            gpsLink: form.gpsLink || ''
          })
        );

        if (form.serviceType === 'Home Delivery' && form.address.trim()) {
          const cleanLabel = (form.addressLabel || 'Home').trim().slice(0, 25);
          const newEntry = {
            id:
              selectedAddressId !== 'new'
                ? selectedAddressId
                : `addr-${Date.now()}`,
            label: cleanLabel,
            address: form.address.trim(),
            locality: form.locality.trim(),
            gpsLink: form.gpsLink || ''
          };
          const filtered = savedAddresses.filter(
            (a) =>
              a.id !== newEntry.id &&
              a.address.toLowerCase() !== newEntry.address.toLowerCase()
          );
          const nextAddresses = [newEntry, ...filtered].slice(0, 6);
          setSavedAddresses(nextAddresses);
          localStorage.setItem('abhi_saved_addresses_v3', JSON.stringify(nextAddresses));
        }
      } catch {}

      setCreatedOrder(saved);
      setStep('success');
    } catch (err) {
      setSubmitError(err?.message || t.order.errors.submitFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForAnotherOrder = () => {
    setErrors({});
    setSubmitError('');
    setCreatedOrder(null);
    setForm((prev) => ({
      ...prev,
      quantity: 1,
      preferredDeliveryTime: defaultMorningSlot,
      isEmergencyOrBulk: false,
      customDeliveryTime: '',
      additionalInstructions: ''
    }));
    setStep('form');
  };

  if (step === 'success' && createdOrder) {
    return (
      <section className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200 shadow-md text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#00387F]">{t.order.successTitle}</h1>
          <p className="text-sm sm:text-base text-[#526173]">{t.order.successDesc}</p>

          <div className="bg-[#EAF6FC] rounded-2xl p-5 text-left space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#526173]">{t.order.orderIdLabel}:</span>
              <span className="font-bold text-[#00387F]">{createdOrder.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526173]">Status:</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                {createdOrder.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526173]">Item:</span>
              <span className="font-semibold text-[#1F2937]">
                {createdOrder.canSize || CAN_SIZES[createdOrder.waterType]} {createdOrder.waterType} ({createdOrder.serviceType})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526173]">Quantity:</span>
              <span className="font-semibold text-[#1F2937]">
                {createdOrder.quantity} × ₹{createdOrder.unitPrice}
              </span>
            </div>
            {createdOrder.serviceType === 'Home Delivery' && (
              <div className="flex justify-between">
                <span className="text-[#526173]">Delivery Slot:</span>
                <span className="font-semibold text-[#00387F]">{createdOrder.preferredDeliveryTime}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#66C2F2]/40 pt-2 text-base font-extrabold text-[#00589E]">
              <span>{t.order.totalAmount}:</span>
              <span>₹{createdOrder.total}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526173]">Payment:</span>
              <span className="font-semibold">{createdOrder.paymentMethod}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={resetForAnotherOrder}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold"
          >
            {t.order.newOrderBtn}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#00387F]">{t.order.heading}</h1>
        <p className="text-sm sm:text-base text-[#526173]">{t.order.subheading}</p>
      </div>

      {/* 1-Tap Repeat Last Order Banner for Daily Repeat Customers */}
      {step === 'form' && lastOrder && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm">
            <span className="font-extrabold text-emerald-900 block">{t.order.repeatBannerTitle}</span>
            <span className="text-emerald-800">
              {lastOrder.quantity} × {CAN_SIZES[lastOrder.waterType]} {lastOrder.waterType} ({lastOrder.serviceType})
            </span>
          </div>
          <button
            type="button"
            onClick={handleRepeatLastOrder}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0"
          >
            {t.order.repeatBannerBtn}
          </button>
        </div>
      )}

      {/* Daily Discount, Functions & Emergency Anytime Banner */}
      <div className="bg-[#FDF091]/45 border border-[#EB2D1F]/25 rounded-2xl px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#00387F]">
        <Tag className="w-4 h-4 text-[#E90303] shrink-0 mt-0.5" />
        <span className="font-medium">{t.order.bulkNotice}</span>
      </div>

      {step === 'review' ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#66C2F2]/50 shadow-md space-y-6">
          <h2 className="text-xl font-extrabold text-[#00387F]">{t.order.confirmBoxTitle}</h2>

          <div className="bg-[#EAF6FC]/70 rounded-2xl p-5 space-y-3 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-xs text-[#526173] block">Customer</span>
                <span className="font-bold text-[#1F2937]">
                  {form.customerName} ({form.customerType})
                </span>
              </div>
              <div>
                <span className="text-xs text-[#526173] block">Phone</span>
                <span className="font-bold text-[#1F2937]">{form.phone.replace(/\D/g, '')}</span>
              </div>
              {form.businessName && (
                <div>
                  <span className="text-xs text-[#526173] block">Business / Event Name</span>
                  <span className="font-bold text-[#1F2937]">{form.businessName}</span>
                </div>
              )}
              <div>
                <span className="text-xs text-[#526173] block">Product &amp; Service</span>
                <span className="font-bold text-[#00387F]">
                  {pricing.canSize} {form.waterType} — {form.serviceType}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#526173] block">Payment Method</span>
                <span className="font-bold text-[#1F2937]">{form.paymentMethod}</span>
              </div>
              {form.serviceType === 'Home Delivery' && (
                <>
                  <div className="sm:col-span-2">
                    <span className="text-xs text-[#526173] block">Delivery Address</span>
                    <span className="font-bold text-[#1F2937]">
                      {form.address}, {form.locality}
                    </span>
                    {form.gpsLink && (
                      <a
                        href={form.gpsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 ml-2 underline"
                      >
                        <MapPin className="w-3.5 h-3.5" /> GPS Pin Attached
                      </a>
                    )}
                  </div>
                  <div>
                    <span className="text-xs text-[#526173] block">Delivery Slot / Time</span>
                    <span className="font-bold text-[#00387F]">{resolvedDeliveryTime}</span>
                  </div>
                </>
              )}
              {form.additionalInstructions && (
                <div className="sm:col-span-2">
                  <span className="text-xs text-[#526173] block">Additional Instructions</span>
                  <span className="font-medium text-[#1F2937]">{form.additionalInstructions}</span>
                </div>
              )}
            </div>

            <div className="border-t border-[#66C2F2]/40 pt-3 flex items-center justify-between text-base font-extrabold text-[#00589E]">
              <span>
                {pricing.quantity} × ₹{pricing.unitPrice}
              </span>
              <span>
                {t.order.totalAmount}: ₹{pricing.total}
              </span>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs sm:text-sm text-amber-900 flex items-start gap-2">
            <Clock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t.order.pendingNotice}</span>
          </div>

          {submitError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-sm text-[#E90303] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep('form')}
              className="flex-1 py-3.5 px-5 rounded-xl border-2 border-[#1885C8]/40 text-[#00387F] font-bold hover:bg-[#EAF6FC]"
            >
              {t.order.editBtn}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinalSubmit}
              className="flex-1 py-3.5 px-5 rounded-xl bg-[#00589E] hover:bg-[#00387F] disabled:opacity-60 text-white font-bold shadow-md"
            >
              {submitting ? t.order.submitting : t.order.submitBtn}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleReview} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 cols: Form Fields */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-5 sm:p-7 border border-[#66C2F2]/40 shadow-sm space-y-5">
            {/* Water Type & Service Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#00387F] mb-2">
                  {t.order.waterType} *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { wt: 'Normal Water', sz: '20L' },
                    { wt: 'Cool Water', sz: '15L' }
                  ].map(({ wt, sz }) => (
                    <button
                      key={wt}
                      type="button"
                      onClick={() => updateField('waterType', wt)}
                      className={`py-3 px-3 rounded-xl text-sm font-bold border-2 transition-all ${
                        form.waterType === wt
                          ? 'bg-[#00589E] text-white border-[#00589E]'
                          : 'bg-white text-[#00387F] border-[#EAF6FC] hover:border-[#46B0EA]'
                      }`}
                    >
                      <span className="block">{wt}</span>
                      <span className="text-[11px] opacity-85">({sz} can)</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#00387F] mb-2">
                  {t.order.serviceType} *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Home Delivery', 'Self-service'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateField('serviceType', st)}
                      className={`py-3 px-3 rounded-xl text-sm font-bold border-2 transition-all ${
                        form.serviceType === st
                          ? 'bg-[#00589E] text-white border-[#00589E]'
                          : 'bg-white text-[#00387F] border-[#EAF6FC] hover:border-[#46B0EA]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Self-service Plant Location shortcut */}
            {form.serviceType === 'Self-service' && plantMapsUrl && (
              <div className="bg-[#EAF6FC] rounded-2xl p-3.5 flex items-center justify-between gap-3 border border-[#66C2F2]/40">
                <span className="text-xs font-bold text-[#00387F]">
                  Need directions to Abhi Mineral Water Plant?
                </span>
                <a
                  href={plantMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00589E] text-white text-xs font-bold shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {t.hero.plantLocationBtn}
                </a>
              </div>
            )}

            {/* Can Size (20L Normal / 15L Cool) & Quantity with Quick Chips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                  {t.order.canSize}
                </label>
                <div className="px-4 py-3 rounded-xl bg-[#EAF6FC] text-[#00387F] font-bold text-sm border border-[#66C2F2]/40">
                  {pricing.canSize} can
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                  {t.order.quantity} *
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateField('quantity', Math.max(1, (parseInt(form.quantity, 10) || 1) - 1))}
                    className="w-11 h-11 rounded-xl bg-[#EAF6FC] hover:bg-[#66C2F2]/40 text-[#00387F] flex items-center justify-center"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={form.quantity}
                    onChange={(e) => updateField('quantity', e.target.value)}
                    className="flex-1 text-center py-2.5 px-3 rounded-xl border border-slate-300 font-bold text-[#00387F] focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('quantity', (parseInt(form.quantity, 10) || 0) + 1)}
                    className="w-11 h-11 rounded-xl bg-[#EAF6FC] hover:bg-[#66C2F2]/40 text-[#00387F] flex items-center justify-center"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[1, 2, 3, 5, 10].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => updateField('quantity', q)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                        Number(form.quantity) === q
                          ? 'bg-[#00589E] text-white border-[#00589E]'
                          : 'bg-[#EAF6FC] text-[#00387F] border-transparent'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                {errors.quantity && <p className="text-xs text-[#E90303] mt-1">{errors.quantity}</p>}
              </div>
            </div>

            {/* Customer Name & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                  {t.order.customerName} *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ravi Kumar"
                  value={form.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  className="w-full py-3 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
                />
                {errors.customerName && (
                  <p className="text-xs text-[#E90303] mt-1">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                  {t.order.phone} *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full py-3 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
                />
                {errors.phone && <p className="text-xs text-[#E90303] mt-1">{errors.phone}</p>}
              </div>
            </div>

            {/* Customer Type: Household, Business, Functions / Events */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-[#00387F]">
                {t.order.customerType} *
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { val: 'Household', icon: HomeIcon },
                  { val: 'Business', icon: Building2 },
                  { val: 'Functions / Events', icon: PartyPopper }
                ].map(({ val, icon: Icon }) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      updateField('customerType', val);
                      if (val === 'Functions / Events') {
                        updateField('isEmergencyOrBulk', true);
                      }
                    }}
                    className={`py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold border-2 flex flex-col sm:flex-row items-center justify-center gap-1.5 ${
                      form.customerType === val
                        ? 'bg-[#EAF6FC] text-[#00387F] border-[#00589E]'
                        : 'bg-white text-[#526173] border-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-center">{val}</span>
                  </button>
                ))}
              </div>

              {(form.customerType === 'Business' || form.customerType === 'Functions / Events') && (
                <div>
                  <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                    {t.order.businessName} {form.customerType === 'Business' ? '*' : '(Optional)'}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      form.customerType === 'Functions / Events'
                        ? 'e.g. Sri Rama Function Hall / Wedding'
                        : 'e.g. Sri Sai Traders'
                    }
                    value={form.businessName}
                    onChange={(e) => updateField('businessName', e.target.value)}
                    className="w-full py-3 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
                  />
                  {errors.businessName && (
                    <p className="text-xs text-[#E90303] mt-1">{errors.businessName}</p>
                  )}
                </div>
              )}
            </div>

            {/* Conditional Home Delivery Fields */}
            {form.serviceType === 'Home Delivery' && (
              <div className="space-y-4 p-4 rounded-2xl bg-[#EAF6FC]/60 border border-[#66C2F2]/40">
                {savedAddresses.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#00387F] flex items-center gap-1.5">
                      <Bookmark className="w-3.5 h-3.5 text-[#00589E]" />
                      {t.order.savedAddressesLabel}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {savedAddresses.map((addr) => (
                        <div
                          key={addr.id}
                          onClick={() => handleSelectSavedAddress(addr)}
                          role="button"
                          tabIndex={0}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                            selectedAddressId === addr.id
                              ? 'bg-[#00589E] text-white border-[#00589E]'
                              : 'bg-white text-[#00387F] border-[#66C2F2]/60 hover:bg-[#EAF6FC]'
                          }`}
                        >
                          <span>{addr.label}</span>
                          {addr.gpsLink && <MapPin className="w-3 h-3 text-emerald-400" />}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSavedAddress(addr.id, e)}
                            className="ml-1 opacity-75 hover:opacity-100"
                            aria-label="Remove saved address"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={handleStartNewAddress}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                          selectedAddressId === 'new'
                            ? 'bg-[#00387F] text-white border-[#00387F]'
                            : 'bg-white text-[#00589E] border-dashed border-[#00589E]'
                        }`}
                      >
                        {t.order.newAddressBtn}
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#00387F] mb-1">
                    {t.order.addressLabelTitle}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {['Home', 'Shop', 'Office', 'Function Hall'].map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => updateField('addressLabel', lbl)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                          form.addressLabel === lbl
                            ? 'bg-[#00589E] text-white border-[#00589E]'
                            : 'bg-white text-[#526173] border-slate-200'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* One-Click Share Exact Delivery Location (GPS) */}
                <div className="bg-white rounded-xl p-3 border border-[#66C2F2]/50 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleShareGpsLocation}
                      disabled={gettingGps}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      {gettingGps ? t.order.sharingGps : t.order.shareGpsBtn}
                    </button>

                    {form.gpsLink && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-emerald-700">{t.order.gpsAttached}</span>
                        <a
                          href={form.gpsLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#00589E] underline font-semibold"
                        >
                          Preview
                        </a>
                        <button
                          type="button"
                          onClick={() => updateField('gpsLink', '')}
                          className="text-[#E90303] font-bold"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>
                  {gpsError && <p className="text-[11px] text-[#E90303]">{gpsError}</p>}
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                    {t.order.address} *
                  </label>
                  <textarea
                    rows={2}
                    placeholder="House No, Street, Landmark (English only)"
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
                  />
                  {errors.address && <p className="text-xs text-[#E90303] mt-1">{errors.address}</p>}
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                    {t.order.locality} *
                  </label>
                  <input
                    type="text"
                    list="abhi-localities-list"
                    placeholder="e.g. Main Road, Gandhi Nagar"
                    value={form.locality}
                    onChange={(e) => updateField('locality', e.target.value)}
                    className="w-full py-3 px-4 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
                  />
                  {deliveryAreas.length > 0 && (
                    <datalist id="abhi-localities-list">
                      {deliveryAreas.map((a, i) => (
                        <option key={i} value={a} />
                      ))}
                    </datalist>
                  )}
                  {errors.locality && (
                    <p className="text-xs text-[#E90303] mt-1">{errors.locality}</p>
                  )}
                </div>

                {/* Quick-Tap Morning Delivery Slots (8:00 AM - 12:00 PM) + 8:00 AM Cutoff */}
                <div className="space-y-2.5 pt-1">
                  <label className="block text-sm font-bold text-[#00387F]">
                    {t.order.deliverySlotLabel} *
                  </label>

                  {!form.isEmergencyOrBulk && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={isAfter8AM}
                          onClick={() =>
                            updateField('preferredDeliveryTime', 'Today (8:00 AM - 12:00 PM)')
                          }
                          className={`py-3 px-3.5 rounded-xl text-left border-2 transition-all ${
                            isAfter8AM
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                              : form.preferredDeliveryTime === 'Today (8:00 AM - 12:00 PM)'
                              ? 'bg-[#00589E] text-white border-[#00589E]'
                              : 'bg-white text-[#00387F] border-[#66C2F2]/50'
                          }`}
                        >
                          <span className="font-bold text-xs sm:text-sm block">
                            Today (8:00 AM – 12:00 PM)
                          </span>
                          <span className="text-[11px] opacity-85">
                            {isAfter8AM ? 'Closed after 8:00 AM' : 'Order before 8:00 AM'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateField('preferredDeliveryTime', 'Tomorrow (8:00 AM - 12:00 PM)')
                          }
                          className={`py-3 px-3.5 rounded-xl text-left border-2 transition-all ${
                            form.preferredDeliveryTime === 'Tomorrow (8:00 AM - 12:00 PM)'
                              ? 'bg-[#00589E] text-white border-[#00589E]'
                              : 'bg-white text-[#00387F] border-[#66C2F2]/50'
                          }`}
                        >
                          <span className="font-bold text-xs sm:text-sm block">
                            Tomorrow (8:00 AM – 12:00 PM)
                          </span>
                          <span className="text-[11px] opacity-85">Next morning delivery</span>
                        </button>
                      </div>

                      {isAfter8AM && (
                        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                          {t.order.cutoffPassedNote}
                        </p>
                      )}
                    </>
                  )}

                  {/* Emergency / Bulk / Function Anytime Toggle */}
                  <div className="bg-white rounded-xl p-3 border border-[#66C2F2]/50 space-y-2.5">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isEmergencyOrBulk}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          updateField('isEmergencyOrBulk', checked);
                          if (!checked) {
                            updateField('preferredDeliveryTime', defaultMorningSlot);
                          }
                        }}
                        className="mt-1 w-4 h-4 accent-[#E90303]"
                      />
                      <div>
                        <span className="text-xs sm:text-sm font-extrabold text-[#00387F] flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5 text-[#E90303]" />
                          {t.order.emergencyToggleLabel}
                        </span>
                        <span className="text-[11px] text-[#526173] block mt-0.5">
                          {t.order.emergencyToggleHint}
                        </span>
                      </div>
                    </label>

                    {form.isEmergencyOrBulk && (
                      <div className="pt-1 space-y-2">
                        <input
                          type="text"
                          placeholder="e.g. Emergency Today 3:00 PM or Function Tomorrow 10:00 AM"
                          value={form.customDeliveryTime}
                          onChange={(e) => updateField('customDeliveryTime', e.target.value)}
                          className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                        />
                        <a
                          href={`tel:${BUSINESS_INFO.phone}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E90303] hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Urgent Call: {BUSINESS_INFO.phone} ({BUSINESS_INFO.contactPerson})
                        </a>
                      </div>
                    )}
                  </div>
                  {errors.preferredDeliveryTime && (
                    <p className="text-xs text-[#E90303] mt-1">{errors.preferredDeliveryTime}</p>
                  )}
                </div>
              </div>
            )}

            {/* Payment Method */}
            <div>
              <label className="block text-sm font-bold text-[#00387F] mb-2">
                {t.order.paymentMethod} *
              </label>
              <div className="grid grid-cols-2 gap-3 max-w-xs">
                {['Cash', 'UPI'].map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => updateField('paymentMethod', pm)}
                    className={`py-2.5 px-4 rounded-xl text-sm font-bold border-2 ${
                      form.paymentMethod === pm
                        ? 'bg-[#00589E] text-white border-[#00589E]'
                        : 'bg-white text-[#00387F] border-slate-200'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            {/* Additional Instructions */}
            <div>
              <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                {t.order.instructions}
              </label>
              <input
                type="text"
                placeholder="Optional note in English"
                value={form.additionalInstructions}
                onChange={(e) => updateField('additionalInstructions', e.target.value)}
                className="w-full py-3 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
              />
              {errors.additionalInstructions && (
                <p className="text-xs text-[#E90303] mt-1">{errors.additionalInstructions}</p>
              )}
            </div>
          </div>

          {/* Right Col: Sticky Live Summary */}
          <div className="space-y-4">
            <div className="bg-[#EAF6FC] rounded-3xl p-6 border border-[#66C2F2]/50 space-y-4 sticky top-24">
              <h2 className="text-lg font-extrabold text-[#00387F]">{t.order.summaryTitle}</h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#526173]">Product:</span>
                  <span className="font-bold text-[#00387F]">
                    {pricing.canSize} {form.waterType}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526173]">Service:</span>
                  <span className="font-bold text-[#1F2937]">{form.serviceType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526173]">{t.order.unitPrice}:</span>
                  <span className="font-bold text-[#1F2937]">₹{pricing.unitPrice}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526173]">Quantity:</span>
                  <span className="font-bold text-[#1F2937]">{pricing.quantity}</span>
                </div>
                <div className="flex justify-between border-t border-[#66C2F2]/50 pt-3 text-lg font-extrabold text-[#00589E]">
                  <span>{t.order.totalAmount}:</span>
                  <span>₹{pricing.total}</span>
                </div>
              </div>

              <div className="bg-white/85 rounded-xl p-2.5 text-[11px] font-semibold text-[#00387F] border border-[#66C2F2]/40">
                {t.order.summaryDiscountHint}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold shadow-md transition-colors"
              >
                {t.order.reviewBtn}
              </button>

              <p className="text-[11px] text-[#526173] text-center">
                {t.order.englishNotice}
              </p>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}

// ============================================================================
// 8. DELIVERY AREAS PAGE
// ============================================================================

function DeliveryAreasPage({ t, areas, navigate }) {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#00387F]">{t.areas.heading}</h1>
        <p className="text-sm sm:text-base text-[#526173]">{t.areas.subheading}</p>
      </div>

      {areas.length === 0 ? (
        <div className="bg-[#EAF6FC]/70 rounded-3xl p-8 border border-[#66C2F2]/40 text-center space-y-4">
          <MapPin className="w-10 h-10 text-[#00589E] mx-auto" />
          <h2 className="text-lg font-bold text-[#00387F]">{t.areas.emptyTitle}</h2>
          <p className="text-sm text-[#526173] max-w-md mx-auto">{t.areas.emptyDesc}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href={`tel:${BUSINESS_INFO.phone}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold text-sm"
            >
              <Phone className="w-4 h-4" />
              {t.areas.callNow}: {BUSINESS_INFO.phone}
            </a>
            <button
              type="button"
              onClick={() => navigate('order')}
              className="px-5 py-3 rounded-xl bg-white border border-[#1885C8]/40 text-[#00387F] font-bold text-sm"
            >
              {t.hero.ctaOrder}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {areas.map((area, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-4 border border-[#66C2F2]/40 shadow-sm flex items-center gap-3"
            >
              <MapPin className="w-5 h-5 text-[#1885C8] shrink-0" />
              <span className="font-bold text-[#00387F] text-sm">{area}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ============================================================================
// 9. ABOUT US PAGE
// ============================================================================

function AboutPage({ t, navigate }) {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#66C2F2]/40 shadow-sm space-y-6">
        <div className="max-w-[340px] mx-auto">
          <AbhiBrandLogo variant="full" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#00387F] text-center">
          {t.about.heading}
        </h1>

        <div className="space-y-4 text-sm sm:text-base text-[#1F2937] leading-relaxed">
          <p>{t.about.p1}</p>
          <p>{t.about.p2}</p>
          <p>{t.about.p3}</p>
        </div>

        <div className="bg-[#EAF6FC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 text-sm">
            <h2 className="font-extrabold text-[#00387F]">{t.about.contactCardTitle}</h2>
            <p className="text-[#526173]">
              {t.about.contactPersonLabel}:{' '}
              <strong className="text-[#1F2937]">{BUSINESS_INFO.contactPerson}</strong>
            </p>
            <p className="text-[#526173]">
              Phone: <strong className="text-[#00589E]">{BUSINESS_INFO.phone}</strong>
            </p>
            <p className="text-[#526173]">
              Email: <strong className="text-[#00589E]">{BUSINESS_INFO.email}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('order')}
            className="px-6 py-3 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold text-sm shrink-0"
          >
            {t.hero.ctaOrder}
          </button>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 10. CONTACT US PAGE
// ============================================================================

function ContactPage({ t, navigate, plantMapsUrl }) {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#00387F]">{t.contact.heading}</h1>
        <p className="text-sm sm:text-base text-[#526173]">{t.contact.subheading}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF6FC] text-[#00589E] flex items-center justify-center">
            <Phone className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-[#526173] text-xs uppercase">{t.contact.phoneLabel}</h2>
          <p className="text-xl font-extrabold text-[#00387F]">{BUSINESS_INFO.phone}</p>
          <a
            href={`tel:${BUSINESS_INFO.phone}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#00589E] hover:underline"
          >
            {t.contact.callBtn} <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF6FC] text-[#00589E] flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-[#526173] text-xs uppercase">{t.contact.emailLabel}</h2>
          <p className="text-sm font-extrabold text-[#00387F] break-all">{BUSINESS_INFO.email}</p>
          <a
            href={`mailto:${BUSINESS_INFO.email}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#00589E] hover:underline"
          >
            {t.contact.emailBtn} <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF6FC] text-[#00589E] flex items-center justify-center">
            <MapPin className="w-5 h-5 text-[#E90303]" />
          </div>
          <h2 className="font-bold text-[#526173] text-xs uppercase">{t.contact.personLabel}</h2>
          <p className="text-xl font-extrabold text-[#00387F]">{BUSINESS_INFO.contactPerson}</p>
          {plantMapsUrl ? (
            <a
              href={plantMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#E90303] hover:underline"
            >
              {t.hero.plantLocationBtn} <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => navigate('order')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#00589E] hover:underline"
            >
              {t.contact.orderCta} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 11. OWNER ADMIN DASHBOARD (PERSISTENT LOGIN, GPS LINKS, WHATSAPP, CSV FIX)
// ============================================================================

function AdminDashboard({
  orders,
  setOrders,
  deliveryAreas,
  setDeliveryAreas,
  plantMapsUrl,
  setPlantMapsUrl,
  reportTimeIST,
  setReportTimeIST,
  appsScriptUrl,
  setAppsScriptUrl
}) {
  const [adminToken, setAdminToken] = useState(() => {
    try {
      return localStorage.getItem('abhi_admin_token_v3') || '';
    } catch {
      return '';
    }
  });
  const [authenticated, setAuthenticated] = useState(() => {
    try {
      return Boolean(localStorage.getItem('abhi_admin_token_v3'));
    } catch {
      return false;
    }
  });

  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('orders'); // 'orders' | 'reports' | 'settings'

  // Filters
  const [search, setSearch] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterWater, setFilterWater] = useState('ALL');
  const [filterService, setFilterService] = useState('ALL');

  // Settings local inputs
  const [newArea, setNewArea] = useState('');
  const [mapsInput, setMapsInput] = useState(plantMapsUrl);

  useEffect(() => {
    setMapsInput(plantMapsUrl);
  }, [plantMapsUrl]);

  const [toast, setToast] = useState('');
  const [syncing, setSyncing] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    if (!authenticated || !adminToken || !appsScriptUrl.trim()) return;
    let cancelled = false;
    setSyncing(true);
    fetch(appsScriptUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'adminListOrders', adminToken })
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (!data.ok) {
          setAuthenticated(false);
          setAdminToken('');
          try {
            localStorage.removeItem('abhi_admin_token_v3');
          } catch {}
        } else {
          setOrders(data.orders || []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSyncing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authenticated, adminToken, appsScriptUrl, setOrders]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (appsScriptUrl.trim()) {
      setSyncing(true);
      try {
        const res = await fetch(appsScriptUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'adminListOrders', adminToken })
        });
        const data = await res.json();
        if (!data.ok) {
          setLoginError(data.error || 'Invalid Admin Password / Token');
        } else {
          setOrders(data.orders || []);
          setAuthenticated(true);
          try {
            localStorage.setItem('abhi_admin_token_v3', adminToken);
          } catch {}
        }
      } catch {
        setLoginError('Could not reach Apps Script backend. Check URL.');
      } finally {
        setSyncing(false);
      }
      return;
    }

    if (adminToken.trim() === '1234') {
      setAuthenticated(true);
      try {
        localStorage.setItem('abhi_admin_token_v3', '1234');
      } catch {}
    } else {
      setLoginError('In Preview Mode, enter 1234 to open the Owner Dashboard.');
    }
  };

  const handleSignOut = () => {
    setAuthenticated(false);
    setAdminToken('');
    try {
      localStorage.removeItem('abhi_admin_token_v3');
    } catch {}
  };

  const handleUpdateOrder = async (orderId, newStatus, confirmedDeliveryTime) => {
    const updatedAt = getNowIST();
    if (appsScriptUrl.trim()) {
      try {
        const res = await fetch(appsScriptUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'adminUpdateOrder',
            adminToken,
            payload: { orderId, status: newStatus, confirmedDeliveryTime }
          })
        });
        const data = await res.json();
        if (!data.ok) {
          showToast(data.error || 'Update failed');
          return;
        }
      } catch {
        showToast('Network error updating order');
        return;
      }
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.orderId === orderId
          ? { ...o, status: newStatus, confirmedDeliveryTime, lastUpdatedAt: updatedAt }
          : o
      )
    );
    showToast(`Order ${orderId} updated.`);
  };

  const handleRefreshLive = async () => {
    if (!appsScriptUrl.trim()) {
      showToast('Showing local preview orders.');
      return;
    }
    setSyncing(true);
    try {
      const res = await fetch(appsScriptUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'adminListOrders', adminToken })
      });
      const data = await res.json();
      if (data.ok) {
        setOrders(data.orders || []);
        showToast('Synced latest orders from Google Sheets.');
      }
    } catch {
      showToast('Failed to sync with Apps Script.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveReportTime = async () => {
    if (appsScriptUrl.trim()) {
      try {
        const res = await fetch(appsScriptUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'adminUpdateReportTime',
            adminToken,
            reportTime: reportTimeIST
          })
        });
        const data = await res.json();
        if (!data.ok) {
          showToast(data.error || 'Failed to update schedule');
          return;
        }
      } catch {
        showToast('Network error updating schedule');
        return;
      }
    }
    showToast(`Daily IST report time saved: ${reportTimeIST} (Asia/Kolkata).`);
  };

  const handleSaveCloudSettings = async (nextAreas, nextMaps) => {
    setDeliveryAreas(nextAreas);
    setPlantMapsUrl(nextMaps);

    if (appsScriptUrl.trim()) {
      try {
        const res = await fetch(appsScriptUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'adminSavePublicConfig',
            adminToken,
            payload: {
              deliveryAreas: nextAreas,
              plantMapsUrl: nextMaps
            }
          })
        });
        const data = await res.json();
        if (data.ok) {
          showToast('Saved & synced to all customer devices!');
          return;
        }
      } catch {
        showToast('Saved locally (could not reach Google Sheets).');
        return;
      }
    }
    showToast('Settings saved.');
  };

  const normalizedOrders = useMemo(() => {
    return orders.map((o) => {
      const displayCreatedAt = normalizeDisplayDateTime(o.createdAt);
      const displayCreatedDate = normalizeDisplayDateOnly(o.createdDate, o.createdAt);
      return {
        ...o,
        createdAt: displayCreatedAt,
        createdDate: displayCreatedDate,
        canSize: o.canSize || CAN_SIZES[o.waterType] || '20L'
      };
    });
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return normalizedOrders.filter((o) => {
      if (filterDate && o.createdDate !== filterDate) return false;
      if (filterStatus !== 'ALL' && o.status !== filterStatus) return false;
      if (filterWater !== 'ALL' && o.waterType !== filterWater) return false;
      if (filterService !== 'ALL' && o.serviceType !== filterService) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${o.orderId} ${o.customerName} ${o.phone} ${o.businessName} ${o.locality}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [normalizedOrders, filterDate, filterStatus, filterWater, filterService, search]);

  const reportDate = filterDate || getTodayDateIST();
  const reportOrders = useMemo(
    () => normalizedOrders.filter((o) => o.createdDate === reportDate),
    [normalizedOrders, reportDate]
  );

  const reportStats = useMemo(() => {
    let cans = 0;
    let total = 0;
    let cashTotal = 0;
    let upiTotal = 0;
    let deliveredTotal = 0;
    const byCombo = {};
    reportOrders.forEach((o) => {
      const val = Number(o.total) || 0;
      const qty = Number(o.quantity) || 0;
      cans += qty;
      total += val;
      if (o.paymentMethod === 'UPI') upiTotal += val;
      else cashTotal += val;
      if (o.status === 'Delivered / Completed') deliveredTotal += val;

      const key = `${o.canSize} ${o.waterType} - ${o.serviceType}`;
      if (!byCombo[key]) byCombo[key] = { orders: 0, cans: 0, total: 0 };
      byCombo[key].orders += 1;
      byCombo[key].cans += qty;
      byCombo[key].total += val;
    });
    return { count: reportOrders.length, cans, total, cashTotal, upiTotal, deliveredTotal, byCombo };
  }, [reportOrders]);

  const exportCSV = (list, filename) => {
    if (!list || list.length === 0) {
      showToast('No orders to download for this selection.');
      return;
    }
    const headers = [
      'Order ID', 'Created Date (IST)', 'Created Time (IST)', 'Customer Name', 'Phone',
      'Customer Type', 'Business / Event Name', 'Can Size', 'Water Type', 'Service Type',
      'Quantity', 'Unit Price', 'Total', 'Address', 'Locality', 'GPS Location',
      'Order Mode', 'Delivery Slot / Time', 'Confirmed Delivery Time',
      'Payment Method', 'Additional Instructions', 'Status', 'Last Updated At'
    ];
    const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...list.map((o) =>
        [
          o.orderId, o.createdDate, o.createdAt, o.customerName, o.phone,
          o.customerType, o.businessName, o.canSize, o.waterType, o.serviceType,
          o.quantity, o.unitPrice, o.total, o.address, o.locality, o.gpsLink || '',
          o.orderMode || 'Regular', o.preferredDeliveryTime, o.confirmedDeliveryTime,
          o.paymentMethod, o.additionalInstructions, o.status, o.lastUpdatedAt
        ]
          .map(escapeCell)
          .join(',')
      )
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
    showToast(`Downloaded ${filename} (${list.length} orders)`);
  };

  if (!authenticated) {
    return (
      <section className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#66C2F2]/50 shadow-md space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF6FC] text-[#00387F] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-center space-y-1">
            <h1 className="text-xl font-extrabold text-[#00387F]">Owner Admin Dashboard</h1>
            <p className="text-xs text-[#526173]">
              Sign in once on this device — you will stay logged in automatically.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#00387F] mb-1.5">
                {appsScriptUrl.trim() ? 'Admin Password (ADMIN_TOKEN)' : 'Preview Mode PIN (Enter 1234)'}
              </label>
              <input
                type="password"
                value={adminToken}
                onChange={(e) => setAdminToken(e.target.value)}
                placeholder={appsScriptUrl.trim() ? 'Enter your admin password' : '1234'}
                className="w-full py-3 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
              />
            </div>

            {loginError && (
              <p className="text-xs text-[#E90303] bg-red-50 p-2.5 rounded-lg">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={syncing}
              className="w-full py-3 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold text-sm"
            >
              {syncing ? 'Verifying...' : 'Sign In'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[#00387F]">Owner Admin Dashboard</h1>
          <p className="text-xs text-[#526173]">
            Connected to Google Sheets &amp; Gmail · Session remembered on this device
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefreshLive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF6FC] text-[#00387F] text-xs font-bold hover:bg-[#66C2F2]/30"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-[#526173] text-xs font-bold hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium no-print">
          {toast}
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#EAF6FC] pb-3 no-print">
        {[
          { id: 'orders', label: `Orders (${normalizedOrders.length})`, icon: FileSpreadsheet },
          { id: 'reports', label: 'Daily Report & Export', icon: Calendar },
          { id: 'settings', label: 'Settings & Areas', icon: Settings }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              tab === id
                ? 'bg-[#00589E] text-white'
                : 'bg-[#EAF6FC] text-[#00387F] hover:bg-[#66C2F2]/30'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="bg-[#EAF6FC]/60 p-4 rounded-2xl space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#526173] absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Name, phone, locality..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="py-2 px-3 rounded-xl border border-slate-300 bg-white text-sm"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="py-2 px-3 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="ALL">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={filterWater}
                onChange={(e) => setFilterWater(e.target.value)}
                className="py-2 px-3 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="ALL">All Water Types</option>
                <option value="Normal Water">Normal Water (20L)</option>
                <option value="Cool Water">Cool Water (15L)</option>
              </select>
              <select
                value={filterService}
                onChange={(e) => setFilterService(e.target.value)}
                className="py-2 px-3 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="ALL">All Services</option>
                <option value="Home Delivery">Home Delivery</option>
                <option value="Self-service">Self-service</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-semibold text-[#526173]">
                Showing {filteredOrders.length} of {normalizedOrders.length} orders
              </span>
              <div className="flex items-center gap-2">
                {filterDate && (
                  <button
                    type="button"
                    onClick={() => setFilterDate('')}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-[#526173]"
                  >
                    Clear Date Filter
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    exportCSV(
                      filteredOrders,
                      `abhi-orders-${filterDate || getTodayDateIST()}.csv`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#00387F] text-white text-xs font-bold hover:bg-[#00589E]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Orders List (CSV)
                </button>
              </div>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-[#EAF6FC] text-center text-sm text-[#526173]">
              No matching orders found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => (
                <AdminOrderCard
                  key={order.orderId}
                  order={order}
                  onUpdate={handleUpdateOrder}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DAILY REPORT & EXPORT */}
      {tab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-5 border border-[#66C2F2]/40 shadow-sm flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-bold text-[#00387F] mb-1">
                  Report Calendar Date (IST)
                </label>
                <input
                  type="date"
                  value={reportDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#00387F] mb-1">
                  Scheduled Daily Email Time (IST)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={reportTimeIST}
                    onChange={(e) => setReportTimeIST(e.target.value)}
                    className="py-2 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleSaveReportTime}
                    className="px-4 py-2 rounded-xl bg-[#00589E] text-white text-xs font-bold"
                  >
                    Save Time
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportCSV(reportOrders, `abhi-daily-report-${reportDate}.csv`)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EAF6FC] text-[#00387F] text-xs font-bold hover:bg-[#66C2F2]/30"
              >
                <Download className="w-4 h-4" />
                Download Excel / CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00387F] text-white text-xs font-bold"
              >
                <Printer className="w-4 h-4" />
                Print / Save PDF
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 space-y-5">
            <div className="border-b border-[#EAF6FC] pb-3">
              <h2 className="text-lg font-extrabold text-[#00387F]">
                Abhi Mineral Water Plant — Daily Report ({reportDate}, IST)
              </h2>
              <p className="text-xs text-[#526173]">
                Includes all orders created on {reportDate} (IST) across all statuses.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-[#EAF6FC] rounded-xl p-3.5">
                <span className="text-xs text-[#526173]">Total Orders</span>
                <p className="text-2xl font-extrabold text-[#00387F]">{reportStats.count}</p>
              </div>
              <div className="bg-[#EAF6FC] rounded-xl p-3.5">
                <span className="text-xs text-[#526173]">Total Cans</span>
                <p className="text-2xl font-extrabold text-[#00387F]">{reportStats.cans}</p>
              </div>
              <div className="bg-[#EAF6FC] rounded-xl p-3.5">
                <span className="text-xs text-[#526173]">Total Value</span>
                <p className="text-2xl font-extrabold text-[#00589E]">₹{reportStats.total}</p>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3.5">
                <span className="text-xs text-emerald-700">Cash / UPI</span>
                <p className="text-sm font-extrabold text-emerald-900 mt-1">
                  Cash: ₹{reportStats.cashTotal}
                </p>
                <p className="text-sm font-extrabold text-emerald-900">
                  UPI: ₹{reportStats.upiTotal}
                </p>
              </div>
              <div className="bg-amber-50 rounded-xl p-3.5">
                <span className="text-xs text-amber-800">Delivered Value</span>
                <p className="text-2xl font-extrabold text-amber-900">
                  ₹{reportStats.deliveredTotal}
                </p>
              </div>
            </div>

            {Object.keys(reportStats.byCombo).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Object.entries(reportStats.byCombo).map(([k, v]) => (
                  <div key={k} className="border border-[#EAF6FC] rounded-xl p-3 text-xs">
                    <p className="font-bold text-[#00387F]">{k}</p>
                    <p className="text-[#526173] mt-1">
                      {v.orders} orders · {v.cans} cans · <strong>₹{v.total}</strong>
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#EAF6FC] text-[#00387F]">
                    <th className="p-2.5">Order ID</th>
                    <th className="p-2.5">Time (IST)</th>
                    <th className="p-2.5">Customer</th>
                    <th className="p-2.5">Phone</th>
                    <th className="p-2.5">Locality</th>
                    <th className="p-2.5">Item</th>
                    <th className="p-2.5">Qty</th>
                    <th className="p-2.5">Total</th>
                    <th className="p-2.5">Payment</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF6FC]">
                  {reportOrders.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-6 text-center text-[#526173]">
                        No orders recorded for {reportDate}.
                      </td>
                    </tr>
                  ) : (
                    reportOrders.map((o) => (
                      <tr key={o.orderId}>
                        <td className="p-2.5 font-semibold">{o.orderId}</td>
                        <td className="p-2.5">{o.createdAt}</td>
                        <td className="p-2.5">
                          {o.customerName}
                          {o.businessName ? ` (${o.businessName})` : ''}
                        </td>
                        <td className="p-2.5">{o.phone}</td>
                        <td className="p-2.5">{o.locality || '-'}</td>
                        <td className="p-2.5">
                          {o.canSize} {o.waterType} / {o.serviceType}
                        </td>
                        <td className="p-2.5">{o.quantity}</td>
                        <td className="p-2.5 font-bold">₹{o.total}</td>
                        <td className="p-2.5">{o.paymentMethod}</td>
                        <td className="p-2.5 font-semibold">{o.status}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PLANT LOCATION & DELIVERY AREAS */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Plant Location Link */}
          <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-[#00387F]">
                1. Plant Location Link (Google Maps URL)
              </h2>
              <p className="text-xs text-[#526173]">
                Paste your Google Maps pin link here — adds a "Plant Location" button on Home, Contact, Footer &amp; Self-service orders.
              </p>
            </div>

            <input
              type="url"
              placeholder="https://maps.app.goo.gl/..."
              value={mapsInput}
              onChange={(e) => setMapsInput(e.target.value)}
              className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 text-xs"
            />

            <button
              type="button"
              onClick={() => handleSaveCloudSettings(deliveryAreas, mapsInput.trim())}
              className="w-full py-3 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold text-sm"
            >
              Save Plant Location
            </button>

            <div className="pt-3 border-t border-[#EAF6FC]">
              <label className="block text-[11px] font-bold text-[#526173] mb-1">
                Apps Script Web App URL
              </label>
              <input
                type="url"
                value={appsScriptUrl}
                onChange={(e) => setAppsScriptUrl(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs text-[#526173]"
              />
            </div>
          </div>

          {/* Delivery Areas Manager (Synced to Google Sheets) */}
          <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#00387F]">
                2. Delivery Areas (Synced to All Phones)
              </h2>
              <p className="text-xs text-[#526173]">
                Areas added here automatically sync to your Google Sheet so all customers see them.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = newArea.trim();
                if (!trimmed) return;
                const next = deliveryAreas.includes(trimmed)
                  ? deliveryAreas
                  : [...deliveryAreas, trimmed];
                setNewArea('');
                handleSaveCloudSettings(next, mapsInput.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="Enter locality name (English)"
                value={newArea}
                onChange={(e) => setNewArea(e.target.value)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#00589E] text-white font-bold text-sm"
              >
                Add Area
              </button>
            </form>

            {deliveryAreas.length === 0 ? (
              <p className="text-sm text-[#526173]">No areas added yet.</p>
            ) : (
              <ul className="space-y-2 max-h-64 overflow-y-auto">
                {deliveryAreas.map((area, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#EAF6FC]/70 text-sm font-semibold text-[#00387F]"
                  >
                    <span>{area}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = deliveryAreas.filter((_, i) => i !== idx);
                        handleSaveCloudSettings(next, mapsInput.trim());
                      }}
                      className="text-[#E90303] hover:bg-red-50 p-1.5 rounded-lg"
                      aria-label="Remove area"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// Individual Order Card inside Admin Dashboard (with 1-Click GPS Map & WhatsApp Confirmation)
function AdminOrderCard({ order, onUpdate }) {
  const [status, setStatus] = useState(order.status);
  const [confirmedTime, setConfirmedTime] = useState(order.confirmedDeliveryTime || '');

  useEffect(() => {
    setStatus(order.status);
    setConfirmedTime(order.confirmedDeliveryTime || '');
  }, [order.status, order.confirmedDeliveryTime]);

  const buildWhatsAppUrl = () => {
    const cleanPhone = String(order.phone || '').replace(/\D/g, '');
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const msg = [
      `Namaste ${order.customerName}! 🙏`,
      `Your order with *Abhi Mineral Water Plant* (${order.orderId}) is *${status}*.`,
      `• Item: ${order.quantity} × ${order.canSize || CAN_SIZES[order.waterType]} ${order.waterType} (${order.serviceType})`,
      `• Total: ₹${order.total} (${order.paymentMethod})`,
      confirmedTime ? `• Confirmed Time: ${confirmedTime}` : `• Delivery Slot: ${order.preferredDeliveryTime || 'Self-service'}`
    ].join('\n');
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-[#66C2F2]/40 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-[#00387F] text-sm">{order.orderId}</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                STATUS_STYLES[order.status] || 'bg-slate-100 text-slate-700'
              }`}
            >
              {order.status}
            </span>
            {order.orderMode === 'Emergency / Bulk' && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-[#E90303]">
                🚨 Emergency / Bulk
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-[#526173] mt-1">
            Date: <strong className="text-[#1F2937]">{order.createdDate}</strong> · Time (IST):{' '}
            <strong className="text-[#1F2937]">{order.createdAt}</strong>
          </p>
        </div>

        <div className="text-right">
          <p className="text-lg font-extrabold text-[#00589E]">₹{order.total}</p>
          <p className="text-xs text-[#526173]">
            {order.quantity} × ₹{order.unitPrice} · {order.paymentMethod}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-[#EAF6FC]/50 p-3.5 rounded-xl">
        <div>
          <span className="text-[#526173] block">Customer</span>
          <strong className="text-[#1F2937]">
            {order.customerName} ({order.customerType})
          </strong>
          {order.businessName && (
            <div className="text-[#00589E] font-semibold">{order.businessName}</div>
          )}
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <a
              href={`tel:${order.phone}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#66C2F2]/60 text-[#00589E] font-bold"
            >
              <Phone className="w-3 h-3" />
              {order.phone}
            </a>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold"
            >
              <MessageCircle className="w-3 h-3" />
              WhatsApp
            </a>
          </div>
        </div>

        <div>
          <span className="text-[#526173] block">Order Details</span>
          <strong className="text-[#00387F]">
            {order.canSize || CAN_SIZES[order.waterType]} {order.waterType}
          </strong>
          <div className="text-[#1F2937]">{order.serviceType}</div>
        </div>

        <div>
          <span className="text-[#526173] block">Delivery Info</span>
          {order.serviceType === 'Home Delivery' ? (
            <>
              <div className="font-semibold text-[#1F2937]">{order.locality}</div>
              <div className="text-[#526173]">{order.address}</div>
              <div className="text-[#00589E] font-semibold mt-0.5">
                Slot: {order.preferredDeliveryTime}
              </div>
              {order.gpsLink && (
                <a
                  href={order.gpsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-1 rounded-lg bg-[#00589E] text-white font-bold"
                >
                  <MapPin className="w-3 h-3 text-[#FDF091]" />
                  Open Delivery GPS Pin
                </a>
              )}
            </>
          ) : (
            <span className="text-[#526173]">Self-service pickup</span>
          )}
        </div>

        <div>
          <span className="text-[#526173] block">Instructions</span>
          <span className="text-[#1F2937]">{order.additionalInstructions || '—'}</span>
        </div>
      </div>

      {/* Owner Status & Confirmed Delivery Time Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="py-2 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-[#00387F]"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Confirmed / Actual delivery time (e.g. 9:30 AM)"
          value={confirmedTime}
          onChange={(e) => setConfirmedTime(e.target.value)}
          className="flex-1 py-2 px-3 rounded-xl border border-slate-300 text-xs"
        />

        <button
          type="button"
          onClick={() => onUpdate(order.orderId, status, confirmedTime)}
          className="px-4 py-2 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white text-xs font-bold"
        >
          Save Update
        </button>
      </div>
    </div>
  );
}
