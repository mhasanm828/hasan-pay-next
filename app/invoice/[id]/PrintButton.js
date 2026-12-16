'use client';
export default function PrintButton(){
 return(<button type="button" className="btn" onClick={()=>window.print()}
  style={{width:'100%',marginTop:18}}>🖨️ Print / PDF Download</button>);
}
