(function () {
  "use strict";
  function byId(id) { return document.getElementById(id); }
  function num(id, fb) { var e = byId(id); if (!e) return fb || 0; var v = parseFloat(e.value); return isFinite(v) ? v : (fb || 0); }
  function setText(id, val) { var e = byId(id); if (e) e.textContent = val; }
  function fmt(v, d) { var dec = typeof d === "number" ? d : 2; if (!isFinite(v) || Math.abs(v) < 0.0000005) v = 0; return v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  function fmtMoney(v) { if (!isFinite(v) || Math.abs(v) < 0.005) return "$0.00"; return (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function formatNeg(v, s) { if (!isFinite(v) || Math.abs(v) < 0.05) return "0.0" + (s || ""); return (v < 0 ? "-" : "") + fmt(Math.abs(v), 1) + (s || ""); }

  function initTheme() {
    var st = null; try { st = localStorage.getItem("imdb_theme"); } catch (e) {}
    if (st === "dark" || st === "light") document.documentElement.setAttribute("data-theme", st);
    var b = byId("theme-toggle");
    if (b) {
      b.addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", cur);
        try { localStorage.setItem("imdb_theme", cur); } catch (e) {}
        b.textContent = cur === "dark" ? "Light" : "Dark";
      });
      b.textContent = document.documentElement.getAttribute("data-theme") === "dark" ? "Light" : "Dark";
    }
  }

  function initHubSearch() {
    var inp = byId("hub-search"); if (!inp) return;
    var cards = Array.prototype.slice.call(document.querySelectorAll(".tool-card"));
    var secs = Array.prototype.slice.call(document.querySelectorAll(".cat-section"));
    var cnt = byId("hub-count");
    function apply() {
      var q = inp.value.trim().toLowerCase(), shown = 0;
      cards.forEach(function (c) { var ok = !q || (c.getAttribute("data-search") || c.textContent).toLowerCase().indexOf(q) !== -1; c.classList.toggle("hidden", !ok); if (ok) shown++; });
      secs.forEach(function (s) { s.classList.toggle("hidden", s.querySelectorAll(".tool-card:not(.hidden)").length === 0); });
      if (cnt) cnt.textContent = shown + " / " + cards.length + " calculators";
    }
    inp.addEventListener("input", apply); apply();
  }

  function runSaas(cfg) {
    var arpu = Math.max(0, num("inp-arpu", cfg.arpu));
    var gm = Math.max(0, Math.min(100, num("inp-gm", cfg.gm))) / 100;
    var churn = Math.max(0.1, Math.min(50, num("inp-churn", cfg.churn))) / 100;
    var cac = Math.max(0, num("inp-cac", cfg.cac));
    var cust = Math.max(0, num("inp-cust", cfg.cust));
    var mult = Math.max(0.5, num("inp-mult", cfg.mult || 3.5));

    var mrr = arpu * cust;
    var arr = mrr * 12;
    var gpPerCust = arpu * gm;
    var ltv = gpPerCust / churn;
    var ltvCac = cac > 0 ? ltv / cac : 0;
    var paybackMo = gpPerCust > 0 ? cac / gpPerCust : 0;
    var churnMrr = mrr * churn;
    var estVal = arr * mult;

    setText("kpi-1", fmtMoney(ltv));
    setText("kpi-2", ltvCac > 0 ? fmt(ltvCac, 2) + "x" : "N/A");
    setText("row-mrr", fmtMoney(mrr));
    setText("row-arr", fmtMoney(arr));
    setText("row-churn-mrr", fmtMoney(churnMrr));
    setText("row-payback", paybackMo > 0 ? fmt(paybackMo, 1) + " months" : "N/A");
    setText("row-gp", fmtMoney(mrr * gm) + " / mo");
    setText("row-val", fmtMoney(estVal) + " (@ " + fmt(mult, 1) + "x ARR)");
  }

  function runCreatorFee(cfg) {
    var price = Math.max(0, num("inp-price", cfg.price));
    var sales = Math.max(0, num("inp-sales", cfg.sales));
    var feePct = Math.max(0, Math.min(60, num("inp-fee-pct", cfg.feePct))) / 100;
    var feeFixed = Math.max(0, num("inp-fee-fixed", cfg.feeFixed));
    var refundPct = Math.max(0, Math.min(50, num("inp-refund", cfg.refund || 3))) / 100;

    var feeUnit = price * feePct + feeFixed;
    var grossMo = price * sales;
    var refundAmt = grossMo * refundPct;
    var feesMo = feeUnit * sales;
    var netMo = grossMo - refundAmt - feesMo;
    var effPct = grossMo > 0 ? (feesMo / grossMo) * 100 : 0;
    var netUnit = price - feeUnit - (price * refundPct);

    setText("kpi-1", fmtMoney(netMo));
    setText("kpi-2", fmtMoney(netUnit));
    setText("row-gross", fmtMoney(grossMo));
    setText("row-fees", fmtMoney(feesMo) + " (" + formatNeg(effPct, "%") + ")");
    setText("row-refund", fmtMoney(refundAmt));
    setText("row-annual", fmtMoney(netMo * 12));
    setText("row-bep-target", fmtMoney(netUnit > 0 ? 1000 / netUnit : 0).replace("$", "") + " sales for $1,000 net");
  }

  function runFreelance(cfg) {
    var targetAnnual = Math.max(0, num("inp-target", cfg.target));
    var overheadMo = Math.max(0, num("inp-overhead", cfg.overhead));
    var taxPct = Math.max(0, Math.min(60, num("inp-tax", cfg.tax))) / 100;
    var weeks = Math.max(1, Math.min(52, num("inp-weeks", cfg.weeks || 46)));
    var billableHrsWk = Math.max(1, Math.min(80, num("inp-hrs", cfg.hrs || 24)));

    var totalNeedNet = targetAnnual + overheadMo * 12;
    var grossNeeded = (1 - taxPct) > 0 ? totalNeedNet / (1 - taxPct) : 0;
    var totalBillableHrs = weeks * billableHrsWk;
    var hourly = totalBillableHrs > 0 ? grossNeeded / totalBillableHrs : 0;
    var dayRate = hourly * 8;
    var retainerMo = grossNeeded / 12;
    var taxReserveYr = grossNeeded * taxPct;

    setText("kpi-1", fmtMoney(hourly) + " / hr");
    setText("kpi-2", fmtMoney(dayRate) + " / day");
    setText("row-gross-yr", fmtMoney(grossNeeded));
    setText("row-retainer", fmtMoney(retainerMo) + " / mo");
    setText("row-tax", fmtMoney(taxReserveYr) + " / yr");
    setText("row-hrs", fmt(totalBillableHrs, 0) + " billable hrs/yr");
    setText("row-overhead", fmtMoney(overheadMo * 12) + " / yr");
  }

  function runPod(cfg) {
    var price = Math.max(0, num("inp-price", cfg.price));
    var shipCharged = Math.max(0, num("inp-ship-chg", cfg.shipChg));
    var baseCost = Math.max(0, num("inp-base", cfg.base));
    var shipCost = Math.max(0, num("inp-ship-cost", cfg.shipCost));
    var feePct = Math.max(0, Math.min(50, num("inp-fee-pct", cfg.feePct))) / 100;
    var feeFixed = Math.max(0, num("inp-fee-fixed", cfg.feeFixed));
    var adUnit = Math.max(0, num("inp-ad", cfg.ad));
    var unitsMo = Math.max(0, num("inp-units", cfg.units || 100));

    var gross = price + shipCharged;
    var fees = gross * feePct + feeFixed;
    var profit = gross - baseCost - shipCost - fees - adUnit;
    var margin = gross > 0 ? (profit / gross) * 100 : 0;
    var preAd = gross - baseCost - shipCost - fees;
    var bepRoas = preAd > 0 ? gross / preAd : 0;

    var pEl = byId("kpi-1");
    setText("kpi-1", fmtMoney(profit));
    if (pEl) { pEl.classList.toggle("neg", profit < 0); pEl.classList.toggle("pos", profit >= 0); }
    setText("kpi-2", formatNeg(margin, "%"));
    setText("row-gross", fmtMoney(gross));
    setText("row-base", fmtMoney(baseCost + shipCost));
    setText("row-fees", fmtMoney(fees));
    setText("row-roas", bepRoas > 0 ? fmt(bepRoas, 2) + "x" : "N/A");
    setText("row-mo-profit", fmtMoney(profit * unitsMo) + " (" + unitsMo + " units/mo)");
  }

  function initCalc() {
    var el = byId("calc-config"); if (!el) return;
    var cfg; try { cfg = JSON.parse(el.textContent); } catch (e) { return; }
    function go() {
      if (cfg.mode === "saas_unit") runSaas(cfg);
      else if (cfg.mode === "creator_fee") runCreatorFee(cfg);
      else if (cfg.mode === "freelance_rate") runFreelance(cfg);
      else if (cfg.mode === "pod_margin") runPod(cfg);
    }
    Array.prototype.slice.call(document.querySelectorAll("#calc-form input, #calc-form select")).forEach(function (i) {
      i.addEventListener("input", go); i.addEventListener("change", go);
    });
    go();
  }

  document.addEventListener("DOMContentLoaded", function () { initTheme(); initHubSearch(); initCalc(); });
})();
