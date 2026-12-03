var ClaimCore = (function () {
  'use strict';
  function text(value, label, limit) {
    if (typeof value !== 'string' || !value.trim()) throw new Error(label + ' is required.');
    value = value.trim();
    if (limit && value.length > limit) throw new Error(label + ' is too long.');
    return value;
  }
  function isoDate(value) {
    value = text(value, 'Date');
    var parsed = new Date(value + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw new Error('Use a valid date in YYYY-MM-DD format.');
    }
    return value;
  }
  function money(value) {
    value = text(String(value), 'Amount');
    if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error('Amount must be positive with at most two decimal places.');
    var parts = value.split('.');
    var cents = Number(parts[0]) * 100 + Number(((parts[1] || '') + '00').slice(0, 2));
    if (!Number.isSafeInteger(cents) || cents < 1 || cents > 1000000000000) throw new Error('Amount is outside the supported range.');
    return cents;
  }
  function exchangeRate(value) {
    value = String(value == null ? '' : value).trim();
    if (!/^\d+(?:\.\d{1,6})?$/.test(value)) throw new Error('Enter an exchange rate with up to six decimal places: 1 alternate currency unit = this many SGD.');
    var parts = value.split('.');
    var whole = String(Number(parts[0]));
    var fraction = (parts[1] || '').replace(/0+$/, '');
    var canonical = whole + (fraction ? '.' + fraction : '');
    if (!Number.isFinite(Number(canonical)) || Number(canonical) <= 0 || Number(canonical) > 1000000) throw new Error('Exchange rate must be greater than zero and at most 1000000.');
    return canonical;
  }
  function currencySettings(code, rate) {
    code = String(code || '').trim().toUpperCase();
    if (!code) return { alternateCurrency: '', exchangeRate: '1' };
    if (!/^[A-Z]{3}$/.test(code) || code === 'SGD') throw new Error('Use a three-letter alternate currency code other than SGD, for example MYR.');
    return { alternateCurrency: code, exchangeRate: exchangeRate(rate) };
  }
  function convertCents(cents, rate) {
    // Decimal rates and amounts remain exact, including half-cent rounding.
    // BigInts are calculation-only; all persisted amounts remain JSON-safe integers.
    var parts = exchangeRate(rate).split('.');
    var denominator = BigInt('1' + '0'.repeat((parts[1] || '').length));
    var numerator = BigInt(parts[0] + (parts[1] || ''));
    var result = (BigInt(cents) * numerator * BigInt(2) + denominator) / (denominator * BigInt(2));
    if (result < BigInt(1) || result > BigInt(1000000000000)) throw new Error('Converted SGD amount is outside the supported range.');
    return Number(result);
  }
  function rateAtSubmission(currency, config, submittedAt) {
    var history = config.currencyHistory;
    var instant = new Date(submittedAt).getTime();
    if (!Array.isArray(history) || !history.length || !Number.isFinite(instant)) {
      throw new Error('The finance exchange rate for this original submission time is unknown. Ask finance to review this claim; the current rate will not be substituted.');
    }
    var selected = null;
    var previousTime = -Infinity;
    history.forEach(function (entry) {
      var time = new Date(entry.effectiveAt).getTime();
      if (!Number.isFinite(time) || time < previousTime) throw new Error('Exchange-rate history needs finance review.');
      previousTime = time;
      if (time <= instant) selected = entry;
    });
    if (!selected || selected.alternateCurrency !== currency) {
      throw new Error('No configured finance exchange rate is known for this currency at the original submission time. Ask finance to review this claim.');
    }
    return exchangeRate(selected.exchangeRate);
  }
  function amountSnapshot(amount, currency, config, previous, submittedAt) {
    currency = String(currency || 'SGD').trim().toUpperCase();
    var original = money(amount);
    var previousCurrency = previous && (previous.currency || 'SGD');
    var rate;
    if (currency === 'SGD') rate = '1';
    // A correction to an existing foreign amount retains its original finance rate.
    else if (previous && previousCurrency === currency && previous.exchangeRate) rate = exchangeRate(previous.exchangeRate);
    else if (submittedAt) rate = rateAtSubmission(currency, config, submittedAt);
    else {
      if (!config.alternateCurrency || currency !== config.alternateCurrency) throw new Error('Choose SGD or this event\'s configured alternate currency.');
      rate = exchangeRate(config.exchangeRate);
    }
    return { currency: currency, originalAmountCents: original, exchangeRate: rate, amountCents: convertCents(original, rate) };
  }
  function monday(date) {
    var parsed = new Date(isoDate(date) + 'T00:00:00Z');
    parsed.setUTCDate(parsed.getUTCDate() - (parsed.getUTCDay() + 6) % 7);
    return parsed.toISOString().slice(0, 10);
  }
  function categories(values) {
    if (!Array.isArray(values)) throw new Error('Enter categories as a list of names and letters.');
    var names = new Set();
    var prefixes = new Set();
    var result = values.map(function (value) {
      if (!value || typeof value !== 'object') throw new Error('Each category needs a name and a letter.');
      var name = text(value.name, 'Category name', 80);
      var prefix = text(value.prefix, 'Category letter').toUpperCase();
      if (!/^[A-Z]$/.test(prefix)) throw new Error('Use one letter from A to Z for each category.');
      if (names.has(name.toLowerCase())) throw new Error('Category names must be different: ' + name);
      if (prefixes.has(prefix)) throw new Error('Each category needs a different letter: ' + prefix);
      names.add(name.toLowerCase()); prefixes.add(prefix);
      return { name: name, prefix: prefix };
    });
    // Reserve room for resource IDs and other settings in the same project property.
    if (encodeURIComponent(JSON.stringify(result)).replace(/%[A-F0-9]{2}/g, 'x').length > 4000) {
      throw new Error('The category list is too long. Shorten the category names.');
    }
    return result;
  }
  function categoryChanges(previous, next, active) {
    if (!active) return;
    (previous || []).forEach(function (old) {
      if (!next.some(function (value) { return value.name === old.name && value.prefix === old.prefix; })) {
        throw new Error('The form is active. Keep existing category names and letters; you may add new categories with unused letters.');
      }
    });
  }
  function normalize(input, config, previousPayload) {
    if (!input || !config) throw new Error('Submission and event configuration are required.');
    var email = text(input.email, 'Collected email', 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('A valid collected email is required.');
    var submitted = new Date(input.submittedAt);
    if (!Number.isFinite(submitted.getTime())) throw new Error('Submission timestamp is invalid.');
    var detailsRequired = config.detailsRequiredAfter && submitted.getTime() >= new Date(config.detailsRequiredAfter).getTime();
    var paymentType = String(input.paymentType || '').trim();
    if (paymentType && ['PayNow', 'Bank account'].indexOf(paymentType) === -1) throw new Error('Choose PayNow or Bank account as the payment method.');
    if (detailsRequired && config.questions && config.questions.paymentType && !paymentType) throw new Error('Choose PayNow or Bank account as the payment method.');
    if (detailsRequired && config.questions && config.questions.currency && !input.currency) throw new Error('Choose the currency of the amount entered.');
    var amount = amountSnapshot(input.amount, input.currency, config, previousPayload, input.submittedAt);
    var congregation = text(input.congregation, 'Congregation', 100);
    if (config.congregations.indexOf(congregation) === -1) throw new Error('Unsupported congregation.');
    if (!Array.isArray(input.fileIds) || input.fileIds.length !== 1 || typeof input.fileIds[0] !== 'string' || !/^[\w-]+$/.test(input.fileIds[0])) {
      throw new Error('Upload exactly one receipt image or PDF for each submission.');
    }
    var category = null;
    if (config.categories && config.categories.length) {
      category = config.categories.find(function (value) { return value.name === input.category; });
      if (!category) throw new Error('Choose an expense category from this event\'s form.');
    }
    // Receipt origin is independent of optional expense categorisation. Historical
    // responses to a form without this question keep an unknown origin.
    var receiptType = input.receiptType;
    var receiptTypeRequired = Boolean(category) || (config.receiptTypeRequiredAfter && submitted.getTime() >= new Date(config.receiptTypeRequiredAfter).getTime());
    if ((receiptTypeRequired || (receiptType !== undefined && receiptType !== null && receiptType !== '')) && ['Hardcopy', 'E-receipt'].indexOf(receiptType) === -1) {
      throw new Error('Choose Hardcopy or E-receipt for the receipt type.');
    }
    var normalized = {
      id: text(input.id, 'Response ID'), personKey: email,
      submittedAt: submitted.toISOString(), week: monday(input.localSubmittedDate),
      payload: {
        email: email, fullName: text(input.fullName, 'Full name', 200),
        paymentDetails: text(input.paymentDetails, 'Payment details', 200),
        purchaseDate: isoDate(input.purchaseDate), description: text(input.description, 'Description', 1000),
        congregation: congregation, amountCents: amount.amountCents, receiptFileId: input.fileIds[0],
        currency: amount.currency, originalAmountCents: amount.originalAmountCents, exchangeRate: amount.exchangeRate
      }
    };
    if (paymentType) normalized.payload.paymentType = paymentType;
    if (category) {
      normalized.payload.category = category.name;
      normalized.payload.categoryPrefix = category.prefix;
    }
    if (['Hardcopy', 'E-receipt'].indexOf(receiptType) !== -1) normalized.payload.receiptType = receiptType;
    return normalized;
  }
  function nextReceipt(records) {
    var ids = new Set();
    var numbers = new Set();
    var highest = 0;
    var labels = new Set();
    records.forEach(function (record) {
      if (!record.id || ids.has(record.id) || !Number.isSafeInteger(record.receiptNumber) || record.receiptNumber < 1 || numbers.has(record.receiptNumber)) {
        throw new Error('Claim register contains duplicate or invalid identities/numbers.');
      }
      if (Object.prototype.hasOwnProperty.call(record, 'receiptLabel')) {
        if (!validReceiptLabel(record.receiptLabel) || labels.has(record.receiptLabel)) throw new Error('Claim register contains duplicate or invalid category receipt numbers.');
        labels.add(record.receiptLabel);
      }
      ids.add(record.id); numbers.add(record.receiptNumber);
      highest = Math.max(highest, record.receiptNumber);
    });
    if (!Number.isSafeInteger(highest + 1)) throw new Error('Receipt sequence is exhausted.');
    return highest + 1;
  }
  function validReceiptLabel(value) {
    return typeof value === 'string' && /^[A-Z][1-9][0-9]*$/.test(value) && Number.isSafeInteger(Number(value.slice(1)));
  }
  function receiptDisplay(record) {
    if (Object.prototype.hasOwnProperty.call(record, 'receiptLabel')) {
      if (!validReceiptLabel(record.receiptLabel)) throw new Error('Invalid category receipt number.');
      return record.receiptLabel;
    }
    return record.receiptNumber;
  }
  function allocateReceipt(records, normalized, config) {
    var number = nextReceipt(records), identity = { receiptNumber: number, reference: config.eventCode + '-' + String(number).padStart(6, '0') };
    var prefix = normalized.payload.categoryPrefix;
    if (prefix) {
      if (!/^[A-Z]$/.test(prefix)) throw new Error('Invalid category letter for receipt numbering.');
      // Count saved labels, including cancelled/error claims and corrected categories.
      // Legacy numeric claims do not retroactively consume category numbers.
      var highest = records.reduce(function (max, record) {
        return record.receiptLabel && record.receiptLabel[0] === prefix ? Math.max(max, Number(record.receiptLabel.slice(1))) : max;
      }, 0);
      if (!Number.isSafeInteger(highest + 1)) throw new Error('Category receipt sequence is exhausted.');
      identity.receiptLabel = prefix + String(highest + 1);
    }
    return identity;
  }
  function findReceipt(records, selector, includeId) {
    var value = String(selector || '').trim();
    var number = /^\d+$/.test(value) ? Number(value) : null;
    var matches = records.filter(function (r) {
      return (includeId && r.id === value) || r.reference === value || String(receiptDisplay(r)) === value || (number !== null && r.receiptNumber === number);
    });
    if (matches.length > 1) throw new Error('Ambiguous receipt lookup. Use the full event reference.');
    return matches[0];
  }
  function weekKey(record) { return record.personKey + '|' + record.week; }
  function weeklyPayload(records, current, config) {
    var matching = records.filter(function (record) {
      return record.personKey === current.personKey && record.week === current.week && record.receiptsReady && record.status !== 'CANCELLED';
    }).sort(function (a, b) { return a.receiptNumber - b.receiptNumber; });
    // An empty payload replaces the old voucher with a non-payable notice.
    var first = matching.length ? matching[0].payload : current.payload;
    matching.forEach(function (record) {
      if (record.payload.fullName !== first.fullName || record.payload.paymentDetails !== first.paymentDetails || (record.payload.paymentType || '') !== (first.paymentType || '')) {
        throw new Error('Name/payment details conflict within this week; finance review is required.');
      }
    });
    var result = {
      fullName: first.fullName, paymentDetails: first.paymentDetails,
      voucherDate: current.week, // Explicit test convention; production date policy remains open.
      eventTitle: config.eventTitle,
      claims: matching.map(function (record) {
        var description = record.payload.description;
        if (record.payload.currency && record.payload.currency !== 'SGD') {
          description += ' [' + record.payload.currency + ' ' + (record.payload.originalAmountCents / 100).toFixed(2) + ' x ' + record.payload.exchangeRate + ' SGD]';
        }
        return { receiptNumber: receiptDisplay(record), description: description, congregation: record.payload.congregation, amountCents: record.payload.amountCents };
      })
    };
    if (first.paymentType) result.paymentType = first.paymentType;
    return result;
  }
  function receiptFilename(number, originalName, mimeType) {
    if (!/^image\//.test(mimeType) && mimeType !== 'application/pdf') throw new Error('Receipt must be an image or PDF.');
    var extension = String(originalName).match(/\.([a-zA-Z0-9]{1,8})$/);
    var fallback = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/webp': 'webp' };
    return String(number) + '.' + (extension ? extension[1].toLowerCase() : fallback[mimeType] || 'img');
  }
  return { normalize: normalize, categories: categories, categoryChanges: categoryChanges, money: money, exchangeRate: exchangeRate, currencySettings: currencySettings, amountSnapshot: amountSnapshot, monday: monday, nextReceipt: nextReceipt, allocateReceipt: allocateReceipt, receiptDisplay: receiptDisplay, validReceiptLabel: validReceiptLabel, findReceipt: findReceipt, weekKey: weekKey, weeklyPayload: weeklyPayload, receiptFilename: receiptFilename };
}());
if (typeof module !== 'undefined') module.exports = ClaimCore;
