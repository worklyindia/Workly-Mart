export type DiscountFields = { price:number; discount_percent?:number|null; discount_starts_at?:string|null; discount_ends_at?:string|null };
export function effectiveDiscount(product:DiscountFields,now=Date.now()):number {
 const percent=Math.min(90,Math.max(0,Number(product.discount_percent??0)));
 if(!Number.isFinite(percent)||percent<=0)return 0;
 if(product.discount_starts_at&&new Date(product.discount_starts_at).getTime()>now)return 0;
 if(product.discount_ends_at&&new Date(product.discount_ends_at).getTime()<now)return 0;
 return percent;
}
export function effectivePrice(product:DiscountFields,now=Date.now()):number {
 return Math.round(Number(product.price)*(1-effectiveDiscount(product,now)/100)*100)/100;
}
