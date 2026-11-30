import React, { useState, useEffect, useMemo } from 'react';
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
  Copy,
  Check,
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
  Info,
  Code2,
  Calendar
} from 'lucide-react';

// ============================================================================
// 1. CONSTANTS, EXACT PRICING MATRIX & BUSINESS FACTS (PER SPECIFICATION V2)
// ============================================================================

const BUSINESS_INFO = {
  nameEn: 'Abhi Mineral Water Plant',
  nameTe: 'అభి వాటర్ ప్లాంట్',
  shortName: 'ABHI',
  contactPerson: 'G. Nagesh',
  phone: '7729083495',
  email: 'abhimineralwaterplant@gmail.com',
  timezone: 'Asia/Kolkata',
  canSize: '20L'
};

// Public Google Apps Script Web App endpoint (admin actions remain protected server-side by ADMIN_TOKEN)
const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxaXRgsiN06-eeW5gpfaBJZ20wn6uO4vHBKyz_2RhPZLPFRRYSk4nnh_dFnSbEaPvkUzg/exec';

// Exact 20L pricing matrix — no invented delivery fees, taxes, or discounts
const PRICE_MATRIX = {
  'Normal Water': {
    'Self-service': 20,
    'Home Delivery': 25
  },
  'Cool Water': {
    'Self-service': 40,
    'Home Delivery': 50
  }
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

// Helper: Calculate unit price and total strictly from PRICE_MATRIX
function calculatePricing(waterType, serviceType, quantity) {
  const unitPrice = PRICE_MATRIX[waterType]?.[serviceType] ?? 0;
  const qty = Math.max(1, parseInt(quantity, 10) || 1);
  return {
    unitPrice,
    quantity: qty,
    total: unitPrice * qty
  };
}

// Helper: Format current date/time in Asia/Kolkata (IST)
function getNowIST() {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(new Date());
  } catch {
    return new Date().toLocaleString();
  }
}

function getTodayDateIST() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    return `${y}-${m}-${d}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

// English-only input validation (allows standard English letters, numbers, and basic punctuation)
const ENGLISH_TEXT_REGEX = /^[A-Za-z0-9\s.,/#'()&:-]*$/;
const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

// ============================================================================
// 2. BILINGUAL DICTIONARY (TELUGU DEFAULT + ENGLISH)
//    Product/service names remain English per specification section 6.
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
      badge: '20L వాటర్ క్యాన్లు మాత్రమే',
      title: 'అభి మినరల్ వాటర్ ప్లాంట్',
      subtitle:
        'గృహాలు మరియు వ్యాపారాల కోసం 20 లీటర్ల Normal Water మరియు Cool Water క్యాన్లు. సెల్ఫ్-సర్వీస్ లేదా హోమ్ డెలివరీ సౌకర్యం.',
      ctaOrder: 'ఇప్పుడే ఆర్డర్ చేయండి',
      ctaPricing: 'ధరలు చూడండి',
      emptyCanNote: 'గమనిక: కస్టమర్లు తమ సొంత ఖాళీ 20L క్యాన్ తీసుకురావాలి / ఇవ్వాలి.'
    },
    highlights: [
      {
        title: '20L క్యాన్లు మాత్రమే',
        desc: 'Normal Water మరియు Cool Water 20L క్యాన్లలో లభిస్తాయి.'
      },
      {
        title: 'గృహాలు & వ్యాపారాలు',
        desc: 'ఇంటి అవసరాలకు మరియు షాపులు/ఆఫీసులకు సరఫరా.'
      },
      {
        title: 'సొంత ఖాళీ క్యాన్',
        desc: 'కస్టమర్ తమ సొంత ఖాళీ 20L క్యాన్ అందించాలి.'
      },
      {
        title: 'Cash & UPI చెల్లింపు',
        desc: 'ఆన్‌లైన్ గేట్‌వే అవసరం లేదు — సులభంగా Cash లేదా UPI ద్వారా చెల్లించండి.'
      }
    ],
    pricing: {
      heading: '20L వాటర్ క్యాన్ ధరలు',
      subheading: 'అన్ని ఆర్డర్లకు స్పష్టమైన మరియు స్థిరమైన ధరలు. అదనపు ఛార్జీలు లేవు.',
      perCan: '/ 20L can',
      orderThis: 'ఈ ఆప్షన్ ఆర్డర్ చేయండి',
      fixedNote:
        'క్యాన్ల సంఖ్యతో సంబంధం లేకుండా యూనిట్ ధర స్థిరంగా ఉంటుంది. మొత్తం = సంఖ్య × యూనిట్ ధర.',
      emptyCanReminder: 'కస్టమర్ తమ సొంత ఖాళీ 20L క్యాన్ తీసుకురావాలి.'
    },
    order: {
      heading: '20L వాటర్ ఆర్డర్ చేయండి',
      subheading: 'ఒక నిమిషంలోపు సులభంగా ఆర్డర్ చేయండి. ఫారమ్ వివరాలను ఇంగ్లీష్‌లో మాత్రమే నమోదు చేయండి.',
      englishNotice: 'దయచేసి పేరు, ఫోన్, చిరునామా వివరాలను English అక్షరాలు మరియు అంకెలలో మాత్రమే టైప్ చేయండి.',
      customerName: 'కస్టమర్ పేరు (English-only)',
      phone: 'ఫోన్ నంబర్ (10 అంకెలు)',
      customerType: 'కస్టమర్ రకం',
      businessName: 'వ్యాపారం / షాప్ పేరు (English-only)',
      canSize: 'క్యాన్ పరిమాణం',
      waterType: 'నీటి రకం',
      serviceType: 'సేవా రకం',
      quantity: 'క్యాన్ల సంఖ్య',
      address: 'పూర్తి చిరునామా (English-only)',
      locality: 'ప్రాంతం / ఏరియా (English-only)',
      preferredTime: 'కోరుకునే డెలివరీ సమయం',
      preferredTimeHint:
        'ఇది మీ అభ్యర్థన మాత్రమే. ఓనర్ అందుబాటును బట్టి సమయాన్ని నిర్ధారిస్తారు.',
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
        timeRequired: 'దయచేసి కోరుకునే డెలివరీ సమయాన్ని నమోదు చేయండి.',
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
      p1: 'అభి మినరల్ వాటర్ ప్లాంట్ (ABHI) గృహాలు మరియు వ్యాపారాల కోసం 20 లీటర్ల Normal Water మరియు Cool Water క్యాన్లను అందిస్తుంది.',
      p2: 'కస్టమర్లు Self-service ద్వారా ప్లాంట్ వద్ద తీసుకోవచ్చు లేదా Home Delivery కోసం ఆర్డర్ చేయవచ్చు. కస్టమర్లు తమ సొంత ఖాళీ 20L క్యాన్ తీసుకురావాలి.',
      p3: 'చెల్లింపులు Cash మరియు UPI ద్వారా స్వీకరించబడతాయి. ఆర్డర్ చేసిన తర్వాత ఓనర్ అందుబాటును బట్టి డెలివరీ సమయాన్ని ధృవీకరిస్తారు.',
      contactCardTitle: 'సంప్రదింపు వివరాలు',
      contactPersonLabel: 'సంప్రదింపు వ్యక్తి'
    },
    contact: {
      heading: 'మమ్మల్ని సంప్రదించండి',
      subheading: 'ఆర్డర్లు లేదా డెలివరీ వివరాల కోసం మాతో నేరుగా మాట్లాడండి.',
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
      badge: 'Only 20L Water Cans',
      title: 'Abhi Mineral Water Plant',
      subtitle:
        '20-litre Normal Water and Cool Water cans for households and businesses. Available for Self-service and Home Delivery.',
      ctaOrder: 'Order Water Now',
      ctaPricing: 'View Pricing',
      emptyCanNote: 'Note: Customers bring their own empty 20L can.'
    },
    highlights: [
      {
        title: 'Only 20L Cans',
        desc: 'Available in Normal Water and Cool Water 20L cans.'
      },
      {
        title: 'Households & Businesses',
        desc: 'Serving both residential homes and local businesses.'
      },
      {
        title: 'Bring Own Empty Can',
        desc: 'Customers provide their own empty 20L water can.'
      },
      {
        title: 'Cash & UPI Payment',
        desc: 'Simple payment via Cash or UPI. No online gateway required.'
      }
    ],
    pricing: {
      heading: '20L Water Can Pricing',
      subheading: 'Clear, fixed pricing per 20L can with no extra fees.',
      perCan: '/ 20L can',
      orderThis: 'Order This Option',
      fixedNote: 'Unit price is fixed regardless of quantity. Total = quantity × unit price.',
      emptyCanReminder: 'Customer brings their own empty 20L can.'
    },
    order: {
      heading: 'Order 20L Water Can',
      subheading: 'Quick guest ordering in under a minute. Please enter form details in English only.',
      englishNotice: 'Please type name, phone, address, and instructions using English letters and standard digits only.',
      customerName: 'Customer Name (English-only)',
      phone: 'Phone Number (10-digit Indian)',
      customerType: 'Customer Type',
      businessName: 'Business Name (English-only)',
      canSize: 'Can Size',
      waterType: 'Water Type',
      serviceType: 'Service Type',
      quantity: 'Quantity (20L cans)',
      address: 'Delivery Address (English-only)',
      locality: 'Locality / Area (English-only)',
      preferredTime: 'Preferred Delivery Time',
      preferredTimeHint:
        'This is a request, not a guaranteed slot. The owner will manually confirm availability.',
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
        timeRequired: 'Please enter your preferred delivery time.',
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
      p1: 'Abhi Mineral Water Plant (ABHI) supplies 20-litre Normal Water and Cool Water cans for both households and businesses.',
      p2: 'Customers can choose Self-service or request Home Delivery. Customers bring their own empty 20L can.',
      p3: 'We accept Cash and UPI payments. Preferred delivery times requested online are manually confirmed by the owner.',
      contactCardTitle: 'Business Contact',
      contactPersonLabel: 'Contact Person'
    },
    contact: {
      heading: 'Contact Us',
      subheading: 'Reach out directly for orders or delivery availability.',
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
// 3. COMPLETE GOOGLE APPS SCRIPT BACKEND CODE (Code.gs)
//    Copy-paste directly into script.google.com under abhimineralwaterplant@gmail.com
// ============================================================================

const GOOGLE_APPS_SCRIPT_CODE = `/**
 * ABHI MINERAL WATER PLANT - GOOGLE APPS SCRIPT BACKEND (Code.gs)
 * Account: abhimineralwaterplant@gmail.com
 * Contact: G. Nagesh | Phone: 7729083495
 * Timezone: Asia/Kolkata (IST)
 *
 * SETUP:
 * 1. Create a private Google Sheet in abhimineralwaterplant@gmail.com
 * 2. Open Extensions -> Apps Script, paste this code into Code.gs
 * 3. In Project Settings -> Script Properties, add:
 *      ADMIN_TOKEN = <choose a strong secret passphrase>
 *      SPREADSHEET_ID = <your Google Sheet ID>
 * 4. Run initializeSheet() once and authorize Google permissions.
 * 5. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * 6. Copy the Web App URL into the React app's Admin -> Backend Setup tab.
 */

const BUSINESS_EMAIL = 'abhimineralwaterplant@gmail.com';
const TIMEZONE = 'Asia/Kolkata';
const ORDERS_SHEET = 'Orders';
const CONFIG_SHEET = 'Config';

const PRICE_MATRIX = {
  'Normal Water': { 'Self-service': 20, 'Home Delivery': 25 },
  'Cool Water':   { 'Self-service': 40, 'Home Delivery': 50 }
};

const VALID_STATUSES = [
  'Pending',
  'Confirmed',
  'Out for delivery / In Progress',
  'Delivered / Completed',
  'Cancelled'
];

function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function initializeSheet() {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(ORDERS_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(ORDERS_SHEET);
    sheet.appendRow([
      'Order ID', 'Created At (IST)', 'Created Date (IST)', 'Customer Name',
      'Phone', 'Customer Type', 'Business Name', 'Can Size', 'Water Type',
      'Service Type', 'Quantity', 'Unit Price', 'Total', 'Address', 'Locality',
      'Preferred Delivery Time', 'Confirmed Delivery Time', 'Payment Method',
      'Additional Instructions', 'Status', 'Last Updated At'
    ]);
    sheet.setFrozenRows(1);
  }
  let cfg = ss.getSheetByName(CONFIG_SHEET);
  if (!cfg) {
    cfg = ss.insertSheet(CONFIG_SHEET);
    cfg.appendRow(['Key', 'Value']);
    cfg.appendRow(['DAILY_REPORT_TIME', '12:00']);
    cfg.appendRow(['DELIVERY_AREAS', '[]']);
  }
  scheduleDailyReportTrigger_('12:00');
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifyAdmin_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN');
  return Boolean(expected && token && token === expected);
}

function sanitize_(val, maxLen) {
  return String(val || '').replace(/[\\r\\n]+/g, ' ').trim().slice(0, maxLen || 200);
}

function formatIST_(date) {
  return Utilities.formatDate(date, TIMEZONE, 'yyyy-MM-dd hh:mm a');
}

function formatDateIST_(date) {
  return Utilities.formatDate(date, TIMEZONE, 'yyyy-MM-dd');
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;

    if (action === 'createOrder') {
      return handleCreateOrder_(body.payload || {});
    }
    if (action === 'adminListOrders') {
      if (!verifyAdmin_(body.adminToken)) return jsonResponse_({ ok: false, error: 'Unauthorized' });
      return handleAdminListOrders_();
    }
    if (action === 'adminUpdateOrder') {
      if (!verifyAdmin_(body.adminToken)) return jsonResponse_({ ok: false, error: 'Unauthorized' });
      return handleAdminUpdateOrder_(body.payload || {});
    }
    if (action === 'adminUpdateReportTime') {
      if (!verifyAdmin_(body.adminToken)) return jsonResponse_({ ok: false, error: 'Unauthorized' });
      return handleUpdateReportTime_(body.reportTime);
    }
    return jsonResponse_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function handleCreateOrder_(p) {
  const englishRegex = /^[A-Za-z0-9\\s.,/#'()&:-]*$/;
  const phoneRegex = /^[6-9]\\d{9}$/;

  const customerName = sanitize_(p.customerName, 80);
  const phone = sanitize_(p.phone, 15).replace(/\\D/g, '');
  const customerType = p.customerType === 'Business' ? 'Business' : 'Household';
  const businessName = customerType === 'Business' ? sanitize_(p.businessName, 100) : '';
  const waterType = p.waterType;
  const serviceType = p.serviceType;
  const quantity = parseInt(p.quantity, 10);
  const paymentMethod = p.paymentMethod;
  const address = serviceType === 'Home Delivery' ? sanitize_(p.address, 250) : '';
  const locality = serviceType === 'Home Delivery' ? sanitize_(p.locality, 100) : '';
  const preferredTime = serviceType === 'Home Delivery' ? sanitize_(p.preferredDeliveryTime, 60) : '';
  const instructions = sanitize_(p.additionalInstructions, 250);

  if (!customerName || !englishRegex.test(customerName)) {
    return jsonResponse_({ ok: false, error: 'Invalid customer name (English only).' });
  }
  if (!phoneRegex.test(phone)) {
    return jsonResponse_({ ok: false, error: 'Invalid 10-digit Indian phone number.' });
  }
  if (customerType === 'Business' && (!businessName || !englishRegex.test(businessName))) {
    return jsonResponse_({ ok: false, error: 'Business name is required (English only).' });
  }
  if (!PRICE_MATRIX[waterType] || !PRICE_MATRIX[waterType][serviceType]) {
    return jsonResponse_({ ok: false, error: 'Unsupported water type or service type.' });
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
    return jsonResponse_({ ok: false, error: 'Invalid quantity.' });
  }
  if (paymentMethod !== 'Cash' && paymentMethod !== 'UPI') {
    return jsonResponse_({ ok: false, error: 'Payment method must be Cash or UPI.' });
  }
  if (serviceType === 'Home Delivery' && (!address || !locality || !preferredTime)) {
    return jsonResponse_({ ok: false, error: 'Address, locality, and preferred time are required for Home Delivery.' });
  }

  // Server-side price recalculation (never trust browser total)
  const unitPrice = PRICE_MATRIX[waterType][serviceType];
  const total = unitPrice * quantity;
  const now = new Date();
  const createdAt = formatIST_(now);
  const createdDate = formatDateIST_(now);
  const orderId = 'ABHI-' + Utilities.formatDate(now, TIMEZONE, 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random() * 900);

  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(ORDERS_SHEET);
  sheet.appendRow([
    orderId, createdAt, createdDate, customerName, phone, customerType,
    businessName, '20L', waterType, serviceType, quantity, unitPrice, total,
    address, locality, preferredTime, '', paymentMethod, instructions,
    'Pending', createdAt
  ]);

  // Immediate new-order notification email
  const subject = '[ABHI New Order] ' + orderId + ' - ' + customerName + ' (Rs. ' + total + ')';
  const bodyText = [
    'New 20L Water Order Received (Status: Pending)',
    '----------------------------------------------',
    'Order ID: ' + orderId,
    'Created At (IST): ' + createdAt,
    'Customer: ' + customerName + ' (' + customerType + (businessName ? ' - ' + businessName : '') + ')',
    'Phone: ' + phone,
    'Item: 20L ' + waterType + ' | ' + serviceType,
    'Quantity: ' + quantity + ' x Rs. ' + unitPrice + ' = Rs. ' + total,
    'Payment: ' + paymentMethod,
    serviceType === 'Home Delivery' ? ('Address: ' + address + ', ' + locality) : 'Pickup: Self-service',
    serviceType === 'Home Delivery' ? ('Preferred Time (Request): ' + preferredTime) : '',
    instructions ? ('Instructions: ' + instructions) : '',
    '',
    'Note: Customer brings own empty 20L can. Please confirm availability with the customer.'
  ].filter(Boolean).join('\\n');

  MailApp.sendEmail(BUSINESS_EMAIL, subject, bodyText);

  return jsonResponse_({
    ok: true,
    order: {
      orderId, createdAt, createdDate, customerName, phone, customerType,
      businessName, canSize: '20L', waterType, serviceType, quantity,
      unitPrice, total, address, locality, preferredDeliveryTime: preferredTime,
      confirmedDeliveryTime: '', paymentMethod, additionalInstructions: instructions,
      status: 'Pending', lastUpdatedAt: createdAt
    }
  });
}

function handleAdminListOrders_() {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(ORDERS_SHEET);
  const rows = sheet.getDataRange().getValues();
  const orders = [];
  for (let i = rows.length - 1; i >= 1; i--) {
    const r = rows[i];
    orders.push({
      orderId: r[0], createdAt: r[1], createdDate: r[2], customerName: r[3],
      phone: String(r[4]), customerType: r[5], businessName: r[6], canSize: r[7],
      waterType: r[8], serviceType: r[9], quantity: Number(r[10]),
      unitPrice: Number(r[11]), total: Number(r[12]), address: r[13],
      locality: r[14], preferredDeliveryTime: r[15], confirmedDeliveryTime: r[16],
      paymentMethod: r[17], additionalInstructions: r[18], status: r[19],
      lastUpdatedAt: r[20]
    });
  }
  return jsonResponse_({ ok: true, orders });
}

function handleAdminUpdateOrder_(p) {
  if (VALID_STATUSES.indexOf(p.status) === -1) {
    return jsonResponse_({ ok: false, error: 'Invalid status' });
  }
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(ORDERS_SHEET);
  const rows = sheet.getDataRange().getValues();
  const updatedAt = formatIST_(new Date());

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === p.orderId) {
      sheet.getRange(i + 1, 17).setValue(sanitize_(p.confirmedDeliveryTime, 60));
      sheet.getRange(i + 1, 20).setValue(p.status);
      sheet.getRange(i + 1, 21).setValue(updatedAt);
      return jsonResponse_({ ok: true, lastUpdatedAt: updatedAt });
    }
  }
  return jsonResponse_({ ok: false, error: 'Order not found' });
}

function handleUpdateReportTime_(timeStr) {
  if (!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(timeStr || '')) {
    return jsonResponse_({ ok: false, error: 'Time must be HH:MM (24-hour IST)' });
  }
  const ss = getSpreadsheet_();
  const cfg = ss.getSheetByName(CONFIG_SHEET);
  const rows = cfg.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === 'DAILY_REPORT_TIME') {
      cfg.getRange(i + 1, 2).setValue(timeStr);
    }
  }
  scheduleDailyReportTrigger_(timeStr);
  return jsonResponse_({ ok: true, reportTime: timeStr });
}

function scheduleDailyReportTrigger_(timeStr) {
  const parts = timeStr.split(':');
  const hour = parseInt(parts[0], 10);
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendDailyCalendarReport') {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger('sendDailyCalendarReport')
    .timeBased()
    .atHour(hour)
    .everyDays(1)
    .inTimezone(TIMEZONE)
    .create();
}

/**
 * Calendar-day only report in IST (Asia/Kolkata):
 * Includes all orders created on today's calendar date up to report send time,
 * across every status (Pending, Confirmed, Out for delivery, Delivered, Cancelled).
 */
function sendDailyCalendarReport() {
  const now = new Date();
  const todayIST = formatDateIST_(now);
  const reportTimestamp = formatIST_(now);
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(ORDERS_SHEET);
  const rows = sheet.getDataRange().getValues();

  const todaysOrders = [];
  let grandTotal = 0;
  let totalCans = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[2]) === todayIST) {
      todaysOrders.push(r);
      totalCans += Number(r[10]) || 0;
      grandTotal += Number(r[12]) || 0;
    }
  }

  let html = '<h2>Abhi Mineral Water Plant - Daily Report (' + todayIST + ')</h2>';
  html += '<p>Generated at (IST): <strong>' + reportTimestamp + '</strong><br>';
  html += 'Total Orders: <strong>' + todaysOrders.length + '</strong> | Total 20L Cans: <strong>' + totalCans + '</strong> | Total Value: <strong>Rs. ' + grandTotal + '</strong></p>';

  if (todaysOrders.length === 0) {
    html += '<p>No orders received on ' + todayIST + ' up to ' + reportTimestamp + '.</p>';
  } else {
    html += '<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-size:12px;">';
    html += '<tr style="background:#EAF6FC;"><th>Order ID</th><th>Customer</th><th>Phone</th><th>Type</th><th>Locality</th><th>Water</th><th>Service</th><th>Qty</th><th>Unit</th><th>Total</th><th>Payment</th><th>Pref. Time</th><th>Status</th></tr>';
    todaysOrders.forEach(function (r) {
      html += '<tr><td>' + r[0] + '</td><td>' + r[3] + (r[6] ? ' (' + r[6] + ')' : '') + '</td><td>' + r[4] + '</td><td>' + r[5] + '</td><td>' + (r[14] || '-') + '</td><td>' + r[8] + '</td><td>' + r[9] + '</td><td>' + r[10] + '</td><td>Rs.' + r[11] + '</td><td>Rs.' + r[12] + '</td><td>' + r[17] + '</td><td>' + (r[15] || '-') + '</td><td><strong>' + r[19] + '</strong></td></tr>';
    });
    html += '</table>';
  }

  MailApp.sendEmail({
    to: BUSINESS_EMAIL,
    subject: '[ABHI Daily Report] ' + todayIST + ' (' + todaysOrders.length + ' orders)',
    htmlBody: html
  });
}
`;

// ============================================================================
// 4. APPROVED BRAND LOGO LOCKUP (SVG FAITHFUL TO PDF ARTWORK)
//    Sunburst + Red Om + Dimensional Blue Telugu "అభి" + Red "వాటర్ ప్లాంట్" + Waves
// ============================================================================

function AbhiBrandLogo({ variant = 'full', className = '' }) {
  // Generate 22 sunburst rays matching the wavy red sun emblem on the left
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
      list.push(`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${(cx + (rInner + 10) * Math.cos(radL)).toFixed(1)} ${(cy + (rInner + 10) * Math.sin(radL)).toFixed(1)} ${xTip.toFixed(1)} ${yTip.toFixed(1)} Q ${(cx + (rInner + 10) * Math.cos(radR)).toFixed(1)} ${(cy + (rInner + 10) * Math.sin(radR)).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} Z`);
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
            <text
              x="82"
              y="81"
              textAnchor="middle"
              fill="#C80000"
              fontSize="42"
              fontWeight="800"
              fontFamily="serif"
            >
              ॐ
            </text>
          </g>
        </svg>
        <div className="leading-none">
          <div
            className="text-xl sm:text-2xl font-extrabold tracking-tight"
            style={{
              color: '#00387F',
              fontFamily: "'Noto Sans Telugu', sans-serif"
            }}
          >
            అభి
          </div>
          <div
            className="text-xs sm:text-sm font-bold -mt-0.5"
            style={{
              color: '#E90303',
              fontFamily: "'Noto Sans Telugu', sans-serif"
            }}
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

        {/* Red & Yellow Sunburst Emblem with Red Om (ॐ) */}
        <g>
          {rays.map((d, idx) => (
            <path key={idx} d={d} fill="#E90303" />
          ))}
          <circle cx="82" cy="68" r="33" fill="url(#abhiSunGrad)" stroke="#EB2D1F" strokeWidth="3" />
          <text
            x="82"
            y="81"
            textAnchor="middle"
            fill="#C80000"
            fontSize="42"
            fontWeight="800"
            fontFamily="serif"
          >
            ॐ
          </text>
        </g>

        {/* Main Stylized Blue Telugu Wordmark: అభి */}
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

        {/* Blue Water Waves & Splash Motif along bottom and sides */}
        <path
          d="M 0 185 Q 55 158 110 198 T 265 204 T 420 195 T 520 175 L 520 245 L 0 245 Z"
          fill="url(#abhiWaveLight)"
        />
        <path
          d="M 0 202 Q 80 180 165 212 T 345 210 T 520 192 L 520 245 L 0 245 Z"
          fill="url(#abhiWaveGrad)"
          opacity="0.9"
        />
        <path
          d="M 12 195 Q 95 218 190 205 T 390 218 T 512 196"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Splash Droplets Left & Right */}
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

        {/* Subtle bubbles in wave */}
        <g fill="#FFFFFF" opacity="0.55">
          <circle cx="74" cy="226" r="4" />
          <circle cx="122" cy="218" r="3" />
          <circle cx="195" cy="228" r="4.5" />
          <circle cx="282" cy="224" r="3.5" />
          <circle cx="368" cy="222" r="5" />
          <circle cx="432" cy="228" r="3.5" />
        </g>

        {/* Red Telugu Descriptor: వాటర్ ప్లాంట్ */}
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
// 5. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Language defaults to Telugu ('te') per spec section 6
  const [lang, setLang] = useState('te');
  const [activePage, setActivePage] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Pre-selected order options when clicking "Order This Option" from Pricing
  const [orderPreset, setOrderPreset] = useState({
    waterType: 'Normal Water',
    serviceType: 'Home Delivery'
  });

  // Orders store (localStorage fallback for instant preview + optional live Apps Script sync)
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('abhi_orders_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Owner-maintainable delivery areas (starts empty — never invent localities!)
  const [deliveryAreas, setDeliveryAreas] = useState(() => {
    try {
      const saved = localStorage.getItem('abhi_delivery_areas_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Configurable daily report time (IST)
  const [reportTimeIST, setReportTimeIST] = useState(() => {
    try {
      return localStorage.getItem('abhi_report_time_v2') || '12:00';
    } catch {
      return '12:00';
    }
  });

  // Live Google Apps Script Web App URL (defaults to deployed backend for all visitors)
  const [appsScriptUrl, setAppsScriptUrl] = useState(() => {
    try {
      return localStorage.getItem('abhi_apps_script_url_v2') || DEFAULT_APPS_SCRIPT_URL;
    } catch {
      return DEFAULT_APPS_SCRIPT_URL;
    }
  });

  // Persist local state safely
  useEffect(() => {
    try {
      localStorage.setItem('abhi_orders_v2', JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('abhi_delivery_areas_v2', JSON.stringify(deliveryAreas));
    } catch {
      // ignore
    }
  }, [deliveryAreas]);

  useEffect(() => {
    try {
      localStorage.setItem('abhi_report_time_v2', reportTimeIST);
    } catch {
      // ignore
    }
  }, [reportTimeIST]);

  useEffect(() => {
    try {
      localStorage.setItem('abhi_apps_script_url_v2', appsScriptUrl);
    } catch {
      // ignore
    }
  }, [appsScriptUrl]);

  const t = COPY[lang];

  const navigate = (page) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderWithPreset = (waterType, serviceType) => {
    setOrderPreset({ waterType, serviceType });
    navigate('order');
  };

  // Save order to live Apps Script if configured, else save locally for preview
  const handleCreateOrder = async (payload) => {
    // Recalculate price independently before saving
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

    // Local preview persistence (simulates Apps Script backend)
    const newOrder = {
      orderId: `ABHI-${todayIST.replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: nowIST,
      createdDate: todayIST,
      customerName: payload.customerName.trim(),
      phone: payload.phone.trim(),
      customerType: payload.customerType,
      businessName: payload.customerType === 'Business' ? payload.businessName.trim() : '',
      canSize: '20L',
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
      lastUpdatedAt: nowIST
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
      {/* Load Noto Sans Telugu + Inter Google Fonts & Print Styles */}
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
          {/* Compact Brand Lockup */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center text-left focus:outline-none rounded-lg p-1 -ml-1"
            aria-label="Abhi Mineral Water Plant Home"
          >
            <AbhiBrandLogo variant="compact" />
          </button>

          {/* Desktop Navigation */}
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

          {/* Right Controls: Language Toggle + Admin + Mobile Menu */}
          <div className="flex items-center gap-2">
            {/* Telugu / English Toggle */}
            <div
              className="inline-flex items-center rounded-full bg-[#EAF6FC] p-1 border border-[#66C2F2]/40"
              role="group"
              aria-label="Language toggle"
            >
              <button
                type="button"
                onClick={() => setLang('te')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  lang === 'te'
                    ? 'bg-[#00589E] text-white shadow-sm'
                    : 'text-[#00387F] hover:text-[#00589E]'
                }`}
              >
                తెలుగు
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  lang === 'en'
                    ? 'bg-[#00589E] text-white shadow-sm'
                    : 'text-[#00387F] hover:text-[#00589E]'
                }`}
              >
                EN
              </button>
            </div>

            {/* Owner Admin Button */}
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

            {/* Mobile Menu Button */}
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

        {/* Mobile Drawer */}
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
                activePage === 'admin'
                  ? 'bg-[#00387F] text-white'
                  : 'text-[#00387F] bg-[#EAF6FC]/60'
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
          />
        )}
        {activePage === 'pricing' && (
          <PricingPage t={t} onOrderPreset={handleOrderWithPreset} />
        )}
        {activePage === 'order' && (
          <OrderPage
            t={t}
            preset={orderPreset}
            onSubmitOrder={handleCreateOrder}
            appsScriptConnected={Boolean(appsScriptUrl.trim())}
          />
        )}
        {activePage === 'areas' && (
          <DeliveryAreasPage t={t} areas={deliveryAreas} navigate={navigate} />
        )}
        {activePage === 'about' && <AboutPage t={t} navigate={navigate} />}
        {activePage === 'contact' && <ContactPage t={t} navigate={navigate} />}
        {activePage === 'admin' && (
          <AdminDashboard
            orders={orders}
            setOrders={setOrders}
            deliveryAreas={deliveryAreas}
            setDeliveryAreas={setDeliveryAreas}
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
          {/* Brand */}
          <div className="space-y-3">
            <div className="bg-white rounded-2xl p-3 inline-block max-w-[230px]">
              <AbhiBrandLogo variant="full" />
            </div>
            <p className="text-sm text-[#EAF6FC]/90 leading-relaxed">
              {BUSINESS_INFO.nameEn} ({BUSINESS_INFO.nameTe}) — 20L Normal Water &amp; Cool Water cans.
            </p>
          </div>

          {/* Quick Links */}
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

          {/* Contact */}
          <div>
            <h3 className="font-bold text-[#FDF091] mb-3 text-sm uppercase tracking-wider">
              {t.footer.contactTitle}
            </h3>
            <div className="space-y-2.5 text-sm text-[#EAF6FC]">
              <p className="font-semibold text-white">{BUSINESS_INFO.contactPerson}</p>
              <a
                href={`tel:${BUSINESS_INFO.phone}`}
                className="flex items-center gap-2 hover:text-white"
              >
                <Phone className="w-4 h-4 text-[#66C2F2]" />
                <span>{BUSINESS_INFO.phone}</span>
              </a>
              <a
                href={`mailto:${BUSINESS_INFO.email}`}
                className="flex items-center gap-2 hover:text-white break-all"
              >
                <Mail className="w-4 h-4 text-[#66C2F2] shrink-0" />
                <span>{BUSINESS_INFO.email}</span>
              </a>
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
// 6. HOME PAGE
// ============================================================================

function HomePage({ t, navigate, onOrderPreset }) {
  const pricingOptions = [
    { waterType: 'Normal Water', serviceType: 'Self-service', price: 20 },
    { waterType: 'Normal Water', serviceType: 'Home Delivery', price: 25 },
    { waterType: 'Cool Water', serviceType: 'Self-service', price: 40 },
    { waterType: 'Cool Water', serviceType: 'Home Delivery', price: 50 }
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#EAF6FC] via-[#EAF6FC]/60 to-white border-b border-[#EAF6FC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Primary Approved Logo */}
          <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-md border border-[#66C2F2]/30">
            <AbhiBrandLogo variant="full" />
          </div>

          {/* Hero Copy & CTAs */}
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

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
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
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#EAF6FC] text-[#00387F] font-bold text-base border-2 border-[#1885C8]/40 transition-colors"
              >
                {t.hero.ctaPricing}
              </button>
            </div>

            <div className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#00387F] bg-[#EAF6FC] px-4 py-2.5 rounded-xl border border-[#66C2F2]/40">
              <Info className="w-4 h-4 text-[#1885C8] shrink-0" />
              <span>{t.hero.emptyCanNote}</span>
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
                {idx === 2 && <Store className="w-5 h-5" />}
                {idx === 3 && <CheckCircle2 className="w-5 h-5" />}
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
                      20L can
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
                    <span className="text-xs text-[#526173] font-medium">{t.pricing.perCan}</span>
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
// 7. PRODUCTS & PRICING PAGE
// ============================================================================

function PricingPage({ t, onOrderPreset }) {
  const rows = [
    { waterType: 'Normal Water', serviceType: 'Self-service', price: 20 },
    { waterType: 'Normal Water', serviceType: 'Home Delivery', price: 25 },
    { waterType: 'Cool Water', serviceType: 'Self-service', price: 40 },
    { waterType: 'Cool Water', serviceType: 'Home Delivery', price: 50 }
  ];

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-[#EAF6FC] text-[#00589E] text-xs font-bold">
          20L can
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#00387F]">{t.pricing.heading}</h1>
        <p className="text-sm sm:text-base text-[#526173]">{t.pricing.subheading}</p>
      </div>

      {/* Responsive Table / Cards */}
      <div className="bg-white rounded-2xl border border-[#66C2F2]/40 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#EAF6FC] text-[#00387F] text-xs sm:text-sm uppercase">
                <th className="py-4 px-5 font-bold">Water Type</th>
                <th className="py-4 px-5 font-bold">Service Type</th>
                <th className="py-4 px-5 font-bold">Price / 20L can</th>
                <th className="py-4 px-5 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF6FC] text-sm sm:text-base">
              {rows.map((r) => (
                <tr key={`${r.waterType}-${r.serviceType}`} className="hover:bg-[#EAF6FC]/30">
                  <td className="py-4 px-5 font-bold text-[#00387F]">{r.waterType}</td>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#EAF6FC] rounded-2xl p-5 border border-[#66C2F2]/40 flex items-start gap-3">
          <Info className="w-5 h-5 text-[#00589E] shrink-0 mt-0.5" />
          <p className="text-sm text-[#00387F] font-medium">{t.pricing.fixedNote}</p>
        </div>
        <div className="bg-[#FDF091]/40 rounded-2xl p-5 border border-[#EB2D1F]/20 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#E90303] shrink-0 mt-0.5" />
          <p className="text-sm text-[#1F2937] font-medium">{t.pricing.emptyCanReminder}</p>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 8. ORDER WATER PAGE (MOBILE-FIRST, UNDER 1 MINUTE, ENGLISH-ONLY INPUTS)
// ============================================================================

function OrderPage({ t, preset, onSubmitOrder, appsScriptConnected }) {
  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    customerType: 'Household',
    businessName: '',
    waterType: preset.waterType || 'Normal Water',
    serviceType: preset.serviceType || 'Home Delivery',
    quantity: 1,
    address: '',
    locality: '',
    preferredDeliveryTime: '',
    paymentMethod: 'Cash',
    additionalInstructions: ''
  });

  // Update preset if navigated from Pricing
  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      waterType: preset.waterType || prev.waterType,
      serviceType: preset.serviceType || prev.serviceType
    }));
  }, [preset]);

  const [errors, setErrors] = useState({});
  const [step, setStep] = useState('form'); // 'form' | 'review' | 'success'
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

      if (!form.preferredDeliveryTime.trim()) {
        e.preferredDeliveryTime = t.order.errors.timeRequired;
      } else if (!ENGLISH_TEXT_REGEX.test(form.preferredDeliveryTime)) {
        e.preferredDeliveryTime = t.order.errors.englishOnly;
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFinalSubmit = async () => {
    if (submitting) return; // Prevent duplicate submission
    setSubmitting(true);
    setSubmitError('');
    try {
      const saved = await onSubmitOrder({
        ...form,
        phone: form.phone.replace(/\D/g, ''),
        quantity: parseInt(form.quantity, 10)
      });
      setCreatedOrder(saved);
      setStep('success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(err?.message || t.order.errors.submitFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setForm({
      customerName: '',
      phone: '',
      customerType: 'Household',
      businessName: '',
      waterType: 'Normal Water',
      serviceType: 'Home Delivery',
      quantity: 1,
      address: '',
      locality: '',
      preferredDeliveryTime: '',
      paymentMethod: 'Cash',
      additionalInstructions: ''
    });
    setErrors({});
    setSubmitError('');
    setCreatedOrder(null);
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
                20L {createdOrder.waterType} ({createdOrder.serviceType})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526173]">Quantity:</span>
              <span className="font-semibold text-[#1F2937]">
                {createdOrder.quantity} × ₹{createdOrder.unitPrice}
              </span>
            </div>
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
            onClick={resetForm}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold"
          >
            {t.order.newOrderBtn}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#00387F]">{t.order.heading}</h1>
        <p className="text-sm sm:text-base text-[#526173]">{t.order.subheading}</p>
      </div>

      {/* English-only input reminder */}
      <div className="bg-[#EAF6FC] border border-[#66C2F2]/50 rounded-2xl px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#00387F]">
        <Info className="w-4 h-4 text-[#00589E] shrink-0 mt-0.5" />
        <span>{t.order.englishNotice}</span>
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
              {form.customerType === 'Business' && (
                <div>
                  <span className="text-xs text-[#526173] block">Business Name</span>
                  <span className="font-bold text-[#1F2937]">{form.businessName}</span>
                </div>
              )}
              <div>
                <span className="text-xs text-[#526173] block">Product &amp; Service</span>
                <span className="font-bold text-[#00387F]">
                  20L {form.waterType} — {form.serviceType}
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
                  </div>
                  <div>
                    <span className="text-xs text-[#526173] block">Preferred Delivery Time</span>
                    <span className="font-bold text-[#1F2937]">{form.preferredDeliveryTime}</span>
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
                  {['Normal Water', 'Cool Water'].map((wt) => (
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
                      {wt}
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

            {/* Can Size (Fixed 20L) & Quantity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                  {t.order.canSize}
                </label>
                <div className="px-4 py-3 rounded-xl bg-[#EAF6FC] text-[#00387F] font-bold text-sm border border-[#66C2F2]/40">
                  20L can (Fixed)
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
                    max="500"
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

            {/* Customer Type & Business Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                  {t.order.customerType} *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { val: 'Household', icon: HomeIcon },
                    { val: 'Business', icon: Building2 }
                  ].map(({ val, icon: Icon }) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateField('customerType', val)}
                      className={`py-2.5 px-3 rounded-xl text-sm font-bold border-2 flex items-center justify-center gap-1.5 ${
                        form.customerType === val
                          ? 'bg-[#EAF6FC] text-[#00387F] border-[#00589E]'
                          : 'bg-white text-[#526173] border-slate-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              {form.customerType === 'Business' && (
                <div>
                  <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                    {t.order.businessName} *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sri Sai Traders"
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

            {/* Conditional Home Delivery Fields (Hidden for Self-service) */}
            {form.serviceType === 'Home Delivery' && (
              <div className="space-y-4 p-4 rounded-2xl bg-[#EAF6FC]/60 border border-[#66C2F2]/40">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                      {t.order.locality} *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Main Road, Gandhi Nagar"
                      value={form.locality}
                      onChange={(e) => updateField('locality', e.target.value)}
                      className="w-full py-3 px-4 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
                    />
                    {errors.locality && (
                      <p className="text-xs text-[#E90303] mt-1">{errors.locality}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#00387F] mb-1.5">
                      {t.order.preferredTime} *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Today 5:00 PM"
                      value={form.preferredDeliveryTime}
                      onChange={(e) => updateField('preferredDeliveryTime', e.target.value)}
                      className="w-full py-3 px-4 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1885C8]"
                    />
                    <p className="text-[11px] text-[#526173] mt-1">{t.order.preferredTimeHint}</p>
                    {errors.preferredDeliveryTime && (
                      <p className="text-xs text-[#E90303] mt-1">{errors.preferredDeliveryTime}</p>
                    )}
                  </div>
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
                  <span className="font-bold text-[#00387F]">20L {form.waterType}</span>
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

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-xl bg-[#00589E] hover:bg-[#00387F] text-white font-bold shadow-md transition-colors"
              >
                {t.order.reviewBtn}
              </button>

              <p className="text-xs text-[#526173] text-center">
                {t.hero.emptyCanNote}
              </p>

              {!appsScriptConnected && (
                <p className="text-[11px] text-[#00589E] bg-white/80 rounded-lg p-2.5 text-center border border-[#66C2F2]/40">
                  Preview Mode: Orders save locally &amp; appear instantly in the Admin tab. Connect Google Apps Script in Admin for live Sheets &amp; Gmail.
                </p>
              )}
            </div>
          </div>
        </form>
      )}
    </section>
  );
}

// ============================================================================
// 9. DELIVERY AREAS PAGE (OWNER-MAINTAINED, ZERO INVENTED LOCALITIES)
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
// 10. ABOUT US PAGE (STRICTLY FACTUAL — NO INVENTED CLAIMS)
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
              {t.about.contactPersonLabel}: <strong className="text-[#1F2937]">{BUSINESS_INFO.contactPerson}</strong>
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
// 11. CONTACT US PAGE
// ============================================================================

function ContactPage({ t, navigate }) {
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
            <Droplets className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-[#526173] text-xs uppercase">{t.contact.personLabel}</h2>
          <p className="text-xl font-extrabold text-[#00387F]">{BUSINESS_INFO.contactPerson}</p>
          <button
            type="button"
            onClick={() => navigate('order')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#00589E] hover:underline"
          >
            {t.contact.orderCta} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 12. OWNER ADMIN DASHBOARD (ORDERS, STATUSES, REPORTS, AREAS & CODE.GS SETUP)
// ============================================================================

function AdminDashboard({
  orders,
  setOrders,
  deliveryAreas,
  setDeliveryAreas,
  reportTimeIST,
  setReportTimeIST,
  appsScriptUrl,
  setAppsScriptUrl
}) {
  const [authenticated, setAuthenticated] = useState(false);
  const [adminToken, setAdminToken] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('orders'); // 'orders' | 'reports' | 'areas' | 'backend'

  // Filters
  const [search, setSearch] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterWater, setFilterWater] = useState('ALL');
  const [filterService, setFilterService] = useState('ALL');

  // Delivery areas input
  const [newArea, setNewArea] = useState('');

  // Feedback banner
  const [toast, setToast] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Sign in (if live Apps Script is connected, verifies token on backend; else uses preview PIN)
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
          setLoginError(data.error || 'Invalid Admin Token');
        } else {
          setOrders(data.orders || []);
          setAuthenticated(true);
        }
      } catch {
        setLoginError('Could not reach Apps Script backend. Check URL.');
      } finally {
        setSyncing(false);
      }
      return;
    }

    // Preview mode login (no secret hardcoded for production)
    if (adminToken.trim() === '1234') {
      setAuthenticated(true);
    } else {
      setLoginError('In Preview Mode, enter 1234 to open the Owner Dashboard.');
    }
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

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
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
  }, [orders, filterDate, filterStatus, filterWater, filterService, search]);

  // Calendar-day IST report calculations
  const reportDate = filterDate || getTodayDateIST();
  const reportOrders = useMemo(
    () => orders.filter((o) => o.createdDate === reportDate),
    [orders, reportDate]
  );

  const reportStats = useMemo(() => {
    let cans = 0;
    let total = 0;
    const byCombo = {};
    reportOrders.forEach((o) => {
      cans += Number(o.quantity) || 0;
      total += Number(o.total) || 0;
      const key = `${o.waterType} - ${o.serviceType}`;
      if (!byCombo[key]) byCombo[key] = { orders: 0, cans: 0, total: 0 };
      byCombo[key].orders += 1;
      byCombo[key].cans += Number(o.quantity) || 0;
      byCombo[key].total += Number(o.total) || 0;
    });
    return { count: reportOrders.length, cans, total, byCombo };
  }, [reportOrders]);

  const exportCSV = (list, filename) => {
    const headers = [
      'Order ID', 'Created At (IST)', 'Customer Name', 'Phone', 'Customer Type',
      'Business Name', 'Can Size', 'Water Type', 'Service Type', 'Quantity',
      'Unit Price', 'Total', 'Address', 'Locality', 'Preferred Delivery Time',
      'Confirmed Delivery Time', 'Payment Method', 'Additional Instructions',
      'Status', 'Last Updated At'
    ];
    const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...list.map((o) =>
        [
          o.orderId, o.createdAt, o.customerName, o.phone, o.customerType,
          o.businessName, o.canSize, o.waterType, o.serviceType, o.quantity,
          o.unitPrice, o.total, o.address, o.locality, o.preferredDeliveryTime,
          o.confirmedDeliveryTime, o.paymentMethod, o.additionalInstructions,
          o.status, o.lastUpdatedAt
        ]
          .map(escapeCell)
          .join(',')
      )
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      showToast('Copy failed — please select the code manually.');
    }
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
              Private owner-only access for Abhi Mineral Water Plant.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#00387F] mb-1.5">
                {appsScriptUrl.trim() ? 'Apps Script Admin Token' : 'Preview Mode PIN (Enter 1234)'}
              </label>
              <input
                type="password"
                value={adminToken}
                onChange={(e) => setAdminToken(e.target.value)}
                placeholder={appsScriptUrl.trim() ? 'Enter server ADMIN_TOKEN' : '1234'}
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
            {appsScriptUrl.trim()
              ? 'Connected to live Google Apps Script backend'
              : 'Preview Mode (local browser storage) — open Backend & Deploy tab to connect Google Sheets'}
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
            onClick={() => {
              setAuthenticated(false);
              setAdminToken('');
            }}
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
          { id: 'orders', label: `Orders (${orders.length})`, icon: FileSpreadsheet },
          { id: 'reports', label: 'Daily Report & Export', icon: Calendar },
          { id: 'areas', label: 'Delivery Areas', icon: MapPin },
          { id: 'backend', label: 'Backend (Code.gs) & Deploy', icon: Code2 }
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
          {/* Search & Filters */}
          <div className="bg-[#EAF6FC]/60 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
              <option value="Normal Water">Normal Water</option>
              <option value="Cool Water">Cool Water</option>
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

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-[#EAF6FC] text-center text-sm text-[#526173]">
              No orders found. Place a test order on the <strong>Order Water</strong> page to see it here immediately.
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
                onClick={() => exportCSV(reportOrders, `abhi-orders-${reportDate}.csv`)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EAF6FC] text-[#00387F] text-xs font-bold hover:bg-[#66C2F2]/30"
              >
                <Download className="w-4 h-4" />
                Export Excel / CSV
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

          {/* Printable Daily Summary */}
          <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 space-y-5">
            <div className="border-b border-[#EAF6FC] pb-3">
              <h2 className="text-lg font-extrabold text-[#00387F]">
                Abhi Mineral Water Plant — Calendar-Day Report ({reportDate}, IST)
              </h2>
              <p className="text-xs text-[#526173]">
                Includes all statuses (Pending, Confirmed, Out for delivery, Delivered, Cancelled) for {reportDate} only.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#EAF6FC] rounded-xl p-4">
                <span className="text-xs text-[#526173]">Total Orders</span>
                <p className="text-2xl font-extrabold text-[#00387F]">{reportStats.count}</p>
              </div>
              <div className="bg-[#EAF6FC] rounded-xl p-4">
                <span className="text-xs text-[#526173]">Total 20L Cans</span>
                <p className="text-2xl font-extrabold text-[#00387F]">{reportStats.cans}</p>
              </div>
              <div className="bg-[#EAF6FC] rounded-xl p-4">
                <span className="text-xs text-[#526173]">Total Value</span>
                <p className="text-2xl font-extrabold text-[#00589E]">₹{reportStats.total}</p>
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
                      <td colSpan={9} className="p-6 text-center text-[#526173]">
                        No orders recorded for {reportDate}.
                      </td>
                    </tr>
                  ) : (
                    reportOrders.map((o) => (
                      <tr key={o.orderId}>
                        <td className="p-2.5 font-semibold">{o.orderId}</td>
                        <td className="p-2.5">
                          {o.customerName}
                          {o.businessName ? ` (${o.businessName})` : ''}
                        </td>
                        <td className="p-2.5">{o.phone}</td>
                        <td className="p-2.5">{o.locality || '-'}</td>
                        <td className="p-2.5">
                          {o.waterType} / {o.serviceType}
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

      {/* TAB 3: OWNER-MAINTAINABLE DELIVERY AREAS */}
      {tab === 'areas' && (
        <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 space-y-5 max-w-2xl">
          <div>
            <h2 className="text-lg font-extrabold text-[#00387F]">Manage Delivery Areas</h2>
            <p className="text-xs text-[#526173]">
              Add your real service localities below. They will immediately appear on the public Delivery Areas page.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = newArea.trim();
              if (!trimmed) return;
              if (!deliveryAreas.includes(trimmed)) {
                setDeliveryAreas((prev) => [...prev, trimmed]);
              }
              setNewArea('');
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
            <ul className="space-y-2">
              {deliveryAreas.map((area, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#EAF6FC]/70 text-sm font-semibold text-[#00387F]"
                >
                  <span>{area}</span>
                  <button
                    type="button"
                    onClick={() => setDeliveryAreas((prev) => prev.filter((_, i) => i !== idx))}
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
      )}

      {/* TAB 4: GOOGLE APPS SCRIPT BACKEND & VERCEL DEPLOYMENT */}
      {tab === 'backend' && (
        <div className="space-y-6">
          {/* Connect Live Apps Script URL */}
          <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 space-y-4">
            <h2 className="text-lg font-extrabold text-[#00387F]">
              1. Connect Live Google Apps Script Web App
            </h2>
            <p className="text-xs sm:text-sm text-[#526173]">
              Paste your deployed Google Apps Script Web App URL here to send real orders to your private Google Sheet and trigger instant Gmail alerts to <strong>{BUSINESS_INFO.email}</strong>. Leave empty to stay in local preview mode.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={appsScriptUrl}
                onChange={(e) => setAppsScriptUrl(e.target.value)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={() => showToast('Apps Script URL saved.')}
                className="px-5 py-2.5 rounded-xl bg-[#00589E] text-white font-bold text-sm"
              >
                Save URL
              </button>
            </div>
          </div>

          {/* Complete Copy-Ready Code.gs */}
          <div className="bg-white rounded-2xl p-6 border border-[#66C2F2]/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#00387F]">
                  2. Complete Google Apps Script Backend (Code.gs)
                </h2>
                <p className="text-xs text-[#526173]">
                  Includes server-side price recalculation, validation, Google Sheets storage, instant Gmail notification, and IST calendar-day daily report scheduler.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00589E] text-white text-xs font-bold"
              >
                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedCode ? 'Copied Code.gs!' : 'Copy Code.gs'}
              </button>
            </div>

            <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs overflow-x-auto max-h-96 leading-relaxed">
              <code>{GOOGLE_APPS_SCRIPT_CODE}</code>
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}

// Individual Order Card inside Admin Dashboard
function AdminOrderCard({ order, onUpdate }) {
  const [status, setStatus] = useState(order.status);
  const [confirmedTime, setConfirmedTime] = useState(order.confirmedDeliveryTime || '');

  useEffect(() => {
    setStatus(order.status);
    setConfirmedTime(order.confirmedDeliveryTime || '');
  }, [order.status, order.confirmedDeliveryTime]);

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
          </div>
          <p className="text-xs text-[#526173] mt-0.5">Created (IST): {order.createdAt}</p>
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
          {order.businessName && <div className="text-[#00589E] font-semibold">{order.businessName}</div>}
          <a href={`tel:${order.phone}`} className="text-[#00589E] font-bold block mt-0.5">
            {order.phone}
          </a>
        </div>

        <div>
          <span className="text-[#526173] block">Order Details</span>
          <strong className="text-[#00387F]">20L {order.waterType}</strong>
          <div className="text-[#1F2937]">{order.serviceType}</div>
        </div>

        <div>
          <span className="text-[#526173] block">Delivery Info</span>
          {order.serviceType === 'Home Delivery' ? (
            <>
              <div className="font-semibold text-[#1F2937]">{order.locality}</div>
              <div className="text-[#526173]">{order.address}</div>
              <div className="text-[#00589E] mt-0.5">Pref: {order.preferredDeliveryTime}</div>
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
          placeholder="Confirmed / Actual delivery time (e.g. 5:30 PM)"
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
