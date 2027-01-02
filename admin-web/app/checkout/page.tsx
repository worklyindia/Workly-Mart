"use client";
import {FormEvent,useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import {effectivePrice} from "@/lib/pricing";

type Address={name:string;phone:string;address:string;city:string;state:string;pincode:string};
type Quote={quote_id:string;expires_at:string;customer_delivery_fee:number;total_courier_estimate:number};
type PaymentMethod="cod"|"razorpay";
type RazorpayOrder={key_id:string;razorpay_order_id:string;amount:number;currency:string;order_id:string};
type RazorpayResult={razorpay_order_id:string;razorpay_payment_id:string;razorpay_signature:string};
declare global { interface Window { Razorpay?: new (options:Record<string,unknown>)=>{open:()=>void;on:(event:string,callback:(response:unknown)=>void)=>void}; } }

function loadRazorpay():Promise<void>{
 return new Promise((resolve,reject)=>{
  if(window.Razorpay){resolve();return;}
  const existing=document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout]');
  if(existing){existing.addEventListener("load",()=>resolve(),{once:true});existing.addEventListener("error",()=>reject(new Error("Razorpay checkout could not load.")),{once:true});return;}
  const script=document.createElement("script");script.src="https://checkout.razorpay.com/v1/checkout.js";script.async=true;script.dataset.razorpayCheckout="true";
  script.onload=()=>resolve();script.onerror=()=>reject(new Error("Razorpay checkout could not load. Check your connection and retry."));document.body.appendChild(script);
 });
}

export default function CheckoutPage(){
 const router=useRouter();
 const [address,setAddress]=useState<Address>({name:"",phone:"",address:"",city:"",state:"",pincode:""});
 const [payment,setPayment]=useState<PaymentMethod>("cod");
 const [quote,setQuote]=useState<Quote|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [subtotal,setSubtotal]=useState(0);
 const [cartReady,setCartReady]=useState(false);
 const load=useCallback(async()=>{
  try{
   const db=createClient();const {data:{user}}=await db.auth.getUser();
   if(!user){router.replace("/auth?next=/checkout");return;}
   const {data,error}=await db.from("cart_items").select("quantity,products(price,discount_percent,discount_starts_at,discount_ends_at,available_quantity,status)").eq("user_id",user.id);
   if(error)throw error;if(!data?.length){router.replace("/cart");return;}
   const invalid=data.some(row=>{const p=row.products as unknown as {available_quantity:number;status:string}|null;return !p||p.status!=="active"||Number(p.available_quantity)<Number(row.quantity);});
   if(invalid)throw new Error("One or more cart items are unavailable or have insufficient stock. Please review your cart.");
   setSubtotal(data.reduce((s,row)=>{const p=row.products as unknown as {price:number;discount_percent?:number|null;discount_starts_at?:string|null;discount_ends_at?:string|null}|null;return s+(p?effectivePrice(p):0)*Number(row.quantity)},0));
  }catch(e){setMessage(e instanceof Error?e.message:"Could not prepare checkout.");}
  finally{setCartReady(true);}
 },[router]);
 useEffect(()=>{void load()},[load]);
 function setField(key:keyof Address,value:string){setAddress(prev=>({...prev,[key]:value}));setQuote(null);}
 async function getQuote(){
  setBusy(true);setMessage("");setQuote(null);
  try{const db=createClient();const {data,error}=await db.functions.invoke("shiprocket-rate-quote",{body:{delivery_pincode:address.pincode,payment_method:payment}});
   if(error)throw error;if(data?.error)throw new Error(data.error);if(!data?.quote_id)throw new Error("Delivery service did not return a verified quote.");setQuote(data as Quote);
  }catch(e){setMessage(e instanceof Error?e.message:"Delivery quote could not be calculated. Check delivery PIN and try again.");}
  finally{setBusy(false);}
 }
 async function startOnlinePayment(orderId:string){
  const db=createClient();
  await loadRazorpay();
  const {data:paymentOrder,error}=await db.functions.invoke("razorpay-payments/create-order",{body:{order_id:orderId}});
  if(error)throw error;if(paymentOrder?.error)throw new Error(paymentOrder.error);
  const details=paymentOrder as RazorpayOrder;
  if(!details.key_id||!details.razorpay_order_id)throw new Error("Payment gateway did not return a valid payment order.");
  const checkout=new window.Razorpay!({
   key:details.key_id,amount:details.amount,currency:details.currency||"INR",name:"Workly Mart",
   description:"Workly Mart order payment",order_id:details.razorpay_order_id,
   handler:async(response:unknown)=>{
    const result=response as RazorpayResult;
    try{
     const {data,error:verifyError}=await db.functions.invoke("razorpay-payments/verify-payment",{body:result});
     if(verifyError)throw verifyError;if(!data?.verified)throw new Error(data?.error||"Payment verification is pending. Check your order status before retrying.");
     router.replace("/orders/"+orderId+"?payment=success");
    }catch(e){setMessage(e instanceof Error?e.message:"Payment verification failed. Your payment will be reconciled by the secure webhook.");}
    finally{setBusy(false);}
   },
   modal:{ondismiss:()=>{setBusy(false);setMessage("Payment window closed. Your order is saved as payment pending; you can retry payment from your order details.");}},
   theme:{color:"#176b3a"},
  });
  checkout.on("payment.failed",(response:unknown)=>{
   const failure=response as {error?:{description?:string}};
   setBusy(false);setMessage(failure.error?.description||"Payment failed. Your order remains unpaid; retry from order details.");
  });
  checkout.open();
 }
 async function placeOrder(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!quote){setMessage("Calculate delivery charges before placing the order.");return;}
  setBusy(true);setMessage("");
  try{
   const db=createClient();
   const {data,error}=await db.rpc("place_order_from_cart_with_delivery",{p_delivery_address:address,p_payment_method:payment,p_delivery_quote:quote});
   if(error)throw error;if(!data)throw new Error("Order confirmation was not returned. Check your order history before retrying.");
   const orderId=String(data);
   if(payment==="razorpay"){await startOnlinePayment(orderId);return;}
   router.replace("/orders?placed="+encodeURIComponent(orderId));
  }catch(e){setBusy(false);setMessage(e instanceof Error?e.message:"Order could not be placed. Check your order history before retrying.");}
 }
 return <main className="catalog-page">
  <header className="catalog-header"><Link href="/" className="catalog-brand">Workly Mart</Link><Link href="/cart">Back to cart</Link></header>
  <section className="catalog-intro"><p className="catalog-eyebrow">SECURE CHECKOUT</p><h1>Delivery details</h1><p>Delivery availability and charges are verified with the existing Shiprocket service.</p></section>
  {!cartReady?<p className="catalog-state">Preparing checkout…</p>:<form className="checkout-layout" onSubmit={placeOrder}>
   <section className="checkout-fields">
    <h2>Shipping address</h2>
    <label className="catalog-search">Full name<input required maxLength={120} value={address.name} onChange={e=>setField("name",e.target.value)}/></label>
    <label className="catalog-search">Mobile number<input required inputMode="numeric" pattern="[0-9]{10}" value={address.phone} onChange={e=>setField("phone",e.target.value)}/></label>
    <label className="catalog-search">Address<textarea required rows={3} maxLength={500} value={address.address} onChange={e=>setField("address",e.target.value)}/></label>
    <div className="checkout-two"><label className="catalog-search">City<input required value={address.city} onChange={e=>setField("city",e.target.value)}/></label><label className="catalog-search">State<input required value={address.state} onChange={e=>setField("state",e.target.value)}/></label></div>
    <label className="catalog-search">PIN code<input required inputMode="numeric" pattern="[0-9]{6}" value={address.pincode} onChange={e=>setField("pincode",e.target.value)}/></label>
    <h2>Payment method</h2>
    <label className="payment-choice"><input type="radio" name="payment" value="cod" checked={payment==="cod"} onChange={()=>{setPayment("cod");setQuote(null);}}/><span><strong>Cash on Delivery</strong><small>Pay when your order arrives.</small></span></label>
    <label className="payment-choice"><input type="radio" name="payment" value="razorpay" checked={payment==="razorpay"} onChange={()=>{setPayment("razorpay");setQuote(null);}}/><span><strong>Pay Online · Razorpay</strong><small>UPI, cards and supported payment methods. Payment is confirmed only after server-side signature verification.</small></span></label>
    <button className="catalog-secondary" type="button" onClick={getQuote} disabled={busy||!/^[0-9]{6}$/.test(address.pincode)}>{busy?"Checking…":"Calculate delivery charges"}</button>
    {quote&&<p className="catalog-success">Delivery available. Customer delivery fee: ₹{Number(quote.customer_delivery_fee).toFixed(2)}. Quote expires {new Date(quote.expires_at).toLocaleTimeString("en-IN")}.</p>}
   </section>
   <aside className="cart-summary"><h2>Order summary</h2><p><span>Items subtotal</span><strong>₹{subtotal.toLocaleString("en-IN",{maximumFractionDigits:2})}</strong></p><p><span>Delivery fee</span><strong>{quote?"₹"+Number(quote.customer_delivery_fee).toFixed(2):"Pending quote"}</strong></p><div className="cart-total"><span>Order total</span><strong>₹{(subtotal+Number(quote?.customer_delivery_fee??0)).toLocaleString("en-IN",{maximumFractionDigits:2})}</strong></div><button className="catalog-view" type="submit" disabled={busy||!quote}>{busy?(payment==="razorpay"?"Opening secure payment…":"Placing order…"):(payment==="razorpay"?"Continue to secure payment":"Place COD order")}</button><p className="catalog-seller">Online payment status is verified by the Workly Mart server and Razorpay webhook. Do not retry if your bank shows a debit; first check order details.</p></aside>
  </form>}
  {message&&<p className="catalog-state catalog-error" role="alert">{message}</p>}
 </main>;
}
