```js
"use strict";

const SUPABASE_URL = "https://iyiksxplsfzzfaupjcna.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_ZH-uyDW-6jkcb-E173Gajw_LcOyCB-A";

if (!window.supabase) {
  console.error("Supabase library was not loaded.");
} else {
  window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
}

const supabaseClient = window.supabaseClient;
```
