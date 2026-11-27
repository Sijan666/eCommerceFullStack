const makePaymentPayload = (data) => {
    let {
        tran_id,
        total,
        desc,
        cus_name,
        cus_email,
        cus_add1,
        cus_add2,
        cus_city,
        cus_state,
        cus_postcode,
        cus_phone
    } = data;

    return {
        store_id: process.env.AAMARPAY_STORE_ID || "aamarpaytest",
        tran_id: tran_id,
        success_url: process.env.AAMARPAY_SUCCESS_URL || "http://www.merchantdomain.com/successpage.html",
        fail_url: process.env.AAMARPAY_FAIL_URL || "http://www.merchantdomain.com/failedpage.html",
        cancel_url: process.env.AAMARPAY_CANCEL_URL || "http://www.merchantdomain.com/cancelpage.html",
        amount: total.toFixed(2),
        currency: "BDT",
        signature_key: process.env.AAMARPAY_SIGNATURE_KEY || "dbb74894e82415a2f7ff0ec3a97e4183",
        desc: desc || "Merchant Registration Payment",
        cus_name: cus_name || "Name",
        cus_email: cus_email || "payer@merchantcusomter.com",
        cus_add1: cus_add1 || "House B-158 Road 22",
        cus_add2: cus_add2 || "Mohakhali DOHS",
        cus_city: cus_city || "Dhaka",
        cus_state: cus_state || "Dhaka",
        cus_postcode: cus_postcode || "1206",
        cus_country: "Bangladesh",
        cus_phone: cus_phone || "+8801704",
        type: "json",
    };
};

module.exports = makePaymentPayload;