export default {
  async fetch(request, env) {
    // ✅ تم استخدام دومين اللوحة والبورت 4022
    const TARGET_HOST = "http://panel.aurexofc.space:4022/";
    const incomingUrl = new URL(request.url);

    const targetUrl = new URL(  
      incomingUrl.pathname + incomingUrl.search,  
      TARGET_HOST  
    );  

    try {  
      const newHeaders = new Headers();  
      const allowedHeaders = [  
        "user-agent",  
        "accept",  
        "accept-language",  
        "referer",  
        "cookie",  
        "authorization",  
        "content-type",  
        "upgrade",            
        "sec-websocket-key",  
        "sec-websocket-version",
        "sec-websocket-extensions"
      ];  

      allowedHeaders.forEach((h) => {  
        const val = request.headers.get(h);  
        if (val) newHeaders.set(h, val);  
      });  

      // ✅ تحديث الهيدر ليطابق الدومين والبورت
      newHeaders.set("host", "panel.aurexofc.space:4022");  

      if (!newHeaders.has("user-agent")) {  
        newHeaders.set("user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)");  
      }  

      let body = null;  
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {  
        body = await request.arrayBuffer();  
      }  

      const response = await fetch(targetUrl.toString(), {  
        method: request.method,  
        headers: newHeaders,  
        body: body,  
        redirect: "manual",  
      });  

      if (response.status >= 300 && response.status < 400) {  
        const location = response.headers.get("location");  
        if (location) {  
          let redirectUrl;  
          try {  
            redirectUrl = new URL(location);  
          } catch {  
            redirectUrl = new URL(location, targetUrl.origin);  
          }  
          
          const fixedHeaders = new Headers(response.headers);  
          fixedHeaders.set("location", incomingUrl.origin + redirectUrl.pathname + redirectUrl.search);  
          fixedHeaders.set("Access-Control-Allow-Origin", "*");  
          return new Response(null, { status: response.status, headers: fixedHeaders });  
        }  
      }  

      const finalHeaders = new Headers(response.headers);  
      finalHeaders.set("Access-Control-Allow-Origin", "*");  
      finalHeaders.delete("content-security-policy");  
      finalHeaders.delete("content-encoding");  

      // ---------------------------------------------------------
      // 🔥 تعديل الاسم في معاينة الرابط (تليجرام، فيسبوك، الخ)
      // ---------------------------------------------------------
      const contentType = finalHeaders.get("content-type");
      
      if (contentType && contentType.includes("text/html")) {
        return new HTMLRewriter()
          .on('title', {
            element(element) {
              // تقدر تغير "My Server" لأي اسم تاني عايزه
              element.setInnerContent("My Server"); 
            }
          })
          .on('meta', {
            element(element) {
              const property = element.getAttribute('property');
              if (property === 'og:title' || property === 'og:site_name' || property === 'og:description') {
                element.setAttribute('content', 'My Server');
              }
              if (property === 'og:image') {
                element.remove(); 
              }
            }
          })
          .transform(new Response(response.body, {
            status: response.status,
            headers: finalHeaders,
          }));
      }

      return new Response(response.body, {  
        status: response.status,  
        headers: finalHeaders,  
      });  
      
    } catch (error) {  
      return new Response("Proxy Error: " + error.message, { status: 500 });  
    }
  },
};