// hyper-sdk-react-webview 1.0.0 still references jcenter(), removed in Gradle 9.
// Its dependencies are served by Maven Central, Google and Juspay's repository.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '../node_modules/hyper-sdk-react-webview/android/build.gradle');
const contents = fs.readFileSync(file, 'utf8');
const updated = contents.replace(/^\s*jcenter\(\)\s*$/gm, '');
if (contents !== updated) fs.writeFileSync(file, updated);

// Resolve the active React Native presentation controller for scene-based iOS apps.
const razorpayFile = path.join(__dirname, '../node_modules/react-native-razorpay/ios/RazorpayCheckout.mm');
let razorpay = fs.readFileSync(razorpayFile, 'utf8');
razorpay = razorpay.replace('#import "RazorpayCheckout.h"', '#import "RazorpayCheckout.h"\n#import <React/RCTUtils.h>');
razorpay = razorpay.replace('dispatch_sync(dispatch_get_main_queue()', 'dispatch_async(dispatch_get_main_queue()');
const start = razorpay.indexOf('        //get root view to present razorpay vc');
const end = razorpay.indexOf('        //Use \'open\' method', start);
if (start >= 0 && end >= start) razorpay = razorpay.slice(0, start) + `        UIViewController *rootViewController = RCTPresentedViewController();
        if (!rootViewController) {
            [RazorpayEventEmitter onPaymentError:0 description:@"Unable to open payment screen. Please try again." andData:nil];
            return;
        }

` + razorpay.slice(end);
razorpay = razorpay.replace(/(#import <React\/RCTUtils.h>\n)+/g, '#import <React/RCTUtils.h>\n');
fs.writeFileSync(razorpayFile, razorpay);
