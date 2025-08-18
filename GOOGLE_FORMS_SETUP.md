# Google Forms Setup for SpinNRewards Redemption System

## Form 1: Mobile/DTH Recharge Redemption

**Form Title:** "Mobile/DTH Recharge Redemption - SpinNRewards"
**Description:** "Redeem your RC for mobile/DTH recharge. Processing time: 12-24 hours"

### Required Fields:
1. **User ID** (Short answer, required)
   - Question: "Your SpinNRewards User ID"
   - Help text: "Found in your profile page"

2. **Full Name** (Short answer, required)
   - Question: "Your Full Name"

3. **Mobile Number for Recharge** (Short answer, required)
   - Question: "Mobile number to be recharged"
   - Validation: Phone number format

4. **Operator** (Dropdown, required)
   - Options: Airtel, Vodafone Idea, Jio, BSNL, Other

5. **Recharge Amount** (Dropdown, required)
   - Options: ₹200, ₹300, ₹500, ₹1000, ₹2000

6. **Current RC Balance** (Short answer, required)
   - Question: "Your current RC balance"

7. **RC to Redeem** (Short answer, required)
   - Question: "Amount of RC you want to redeem"

---

## Form 2: UPI Transfer Redemption

**Form Title:** "UPI Transfer Redemption - SpinNRewards"
**Description:** "Redeem your RC via UPI transfer. Processing time: 12-24 hours"

### Required Fields:
1. **User ID** (Short answer, required)
2. **Full Name** (Short answer, required)
3. **UPI ID** (Short answer, required)
   - Question: "Your UPI ID (e.g., name@paytm)"
   - Help text: "Ensure UPI ID is correct for successful transfer"
4. **Transfer Amount** (Dropdown, required)
   - Options: ₹200, ₹300, ₹500, ₹1000, ₹2000, ₹5000
5. **Current RC Balance** (Short answer, required)
6. **RC to Redeem** (Short answer, required)

---

## Form 3: Gift Cards Redemption

**Form Title:** "Gift Cards Redemption - SpinNRewards"
**Description:** "Redeem your RC for gift cards. Processing time: 24-48 hours"

### Required Fields:
1. **User ID** (Short answer, required)
2. **Full Name** (Short answer, required)
3. **Email Address** (Email, required)
   - Question: "Email address for gift card delivery"
4. **Gift Card Type** (Dropdown, required)
   - Options: Amazon, Google Play, Steam, Netflix, Spotify, Other
5. **Gift Card Amount** (Dropdown, required)
   - Options: ₹200, ₹500, ₹1000, ₹2000, ₹5000
6. **Current RC Balance** (Short answer, required)
7. **RC to Redeem** (Short answer, required)

---

## Form 4: Cryptocurrency Redemption

**Form Title:** "Cryptocurrency Redemption - SpinNRewards"
**Description:** "Redeem your RC for cryptocurrency. Processing time: 24-48 hours"

### Required Fields:
1. **User ID** (Short answer, required)
2. **Full Name** (Short answer, required)
3. **Cryptocurrency Type** (Dropdown, required)
   - Options: USDT (TRC20), USDT (ERC20), TON, Other
4. **Wallet Address** (Long answer, required)
   - Question: "Your cryptocurrency wallet address"
   - Help text: "Double-check address - incorrect addresses will cause loss of funds"
5. **Amount in USD** (Dropdown, required)
   - Options: $12, $25, $50, $100, $200, $500
6. **Current RC Balance** (Short answer, required)
7. **RC to Redeem** (Short answer, required)

---

## Setup Instructions:

### For Each Form:
1. **Response Settings:**
   - Enable "Collect email addresses"
   - Enable "Limit to 1 response"
   - Enable "Edit after submit"

2. **Link to Google Sheets:**
   - Click "Responses" tab
   - Click Google Sheets icon
   - Create new spreadsheet for each form

3. **Get Form URLs:**
   - Click "Send" button
   - Copy the shareable link
   - Use these URLs in your SpinNRewards platform

### Form URL Format:
After creating each form, you'll get URLs like:
- `https://docs.google.com/forms/d/FORM_ID/viewform`

Replace the placeholder URLs in your redemption page with these real Google Form URLs.

### Email Notifications:
1. Click Settings (gear icon)
2. Go to "Responses"
3. Enable "Get email notifications for new responses"

This ensures you get notified immediately when users submit redemption requests.