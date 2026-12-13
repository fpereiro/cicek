/*
çiçek - v3.5.0

Written by Federico Pereiro (fpereiro@gmail.com) and released into the public domain.

To run the test first run `node test` at the command prompt and then open the url `localhost:8000` with your browser.
*/

(function () {

   // *** SETUP ***

   var isNode = typeof exports === 'object';
   var dale   = isNode ? require ('dale')   : window.dale;
   var teishi = isNode ? require ('teishi') : window.teishi;
   var type   = teishi.type;

   if (isNode) {

      var cicek  = require ('./cicek.js');
      var reply  = cicek.reply;
      var fs     = require ('fs');

      var echo = function (request, response) {

         if (response.echo === undefined) {
            response.echo = true;
            cicek.log ('Passing through common route.');
            return response.next ();
         }

         request.data.body = request.body;

         if (dale.keys (request.data.files).length > 0) {
            var onefile = request.data.files [dale.keys (request.data.files) [0]];
            if (type (onefile) === 'array') onefile = onefile [0];
            fs.readFile (onefile, 'utf8', function (error, data) {
               if (error) return reply (response, 500, error);
               request.data.fileContent = data;
               reply (response, 200, JSON.stringify (request.data, null, '   '), {'content-encoding': request.data.query && request.data.query.compression ? false : undefined}, 'application/json');
            });
         }
         else reply (response, 200, JSON.stringify (request.data, null, '   '), {'content-encoding': request.data.query && request.data.query.compression ? false : undefined}, 'application/json');

      }

      // Buffer.from only takes strings since node 4.5 (in 4.0-4.4 it is inherited from Uint8Array.from); before that, use the Buffer constructor.
      var toBuffer = Buffer.from && Buffer.from !== Uint8Array.from ? function (string) {return Buffer.from (string)} : function (string) {return new Buffer (string)};

      var cookieSet = function (request, response) {
         reply (response, 200, '', {
            'set-cookie': cicek.cookie.write ('rat', 'salad', {expires: new Date (10000000000000)})
         });
      }

      var cookieSetUnquoted = function (request, response) {
         reply (response, 200, '', {
            'set-cookie': cicek.cookie.write ('rat', 'salad', {expires: new Date (10000000000000)}).replace (/"/g, '')
         });
      }

      var cookieDelete = function (request, response) {
         reply (response, 200, '', {
            'set-cookie': cicek.cookie.write ('rat', false)
         });
      }

      // Cookie parsing, checked before the cookie secret is set: quotes around values and the trailing semicolon are optional.
      dale.go ([
         ['a=foo; b=bar',      {a: 'foo', b: 'bar'}],
         ['a="foo"; b="bar";', {a: 'foo', b: 'bar'}],
         ['a="x=y"; b=c=d',    {a: 'x=y', b: 'c=d'}]
      ], function (v) {
         var parsed = cicek.cookie.read (v [0]);
         if (teishi.str (parsed) !== teishi.str (v [1])) throw new Error ('cicek.cookie.read: expected ' + teishi.str (v [1]) + ' for ' + v [0] + ', got ' + teishi.str (parsed));
      });

      cicek.options.cookieSecret  = 'c0okies3cret';
      cicek.options.log.file.path = 'cicek.log';
      //cicek.options.log.file.rotationSize = 0,
      //cicek.options.log.file.rotationFreq = 0.1,
      cicek.options.log.body = function (log) {
         return log.url.match (/auth/) === null;
      }
      cicek.options.headers ['x-powered-by'] = 'cicek';
      cicek.options.busboy = function (request) {
         return request.url === '/uploadLimit' ? {limits: {fileSize: 20}} : {};
      }

      cicek.cluster ();

      cicek.listen ({port: 8000}, [
         ['all', '*', echo],
         ['get', [], echo],
         ['get', '/', reply, dale.go (['files/dale/dale.js', 'files/teishi/teishi.js', 'files/cocholate/cocholate.js', 'files/test.js'], function (v) {return '<script src="' + v + '"></script>'}).join (''), 'html'],
         ['get', 'files/(*)', cicek.file, ['.', '..', 'node_modules']],
         ['get', 'filesPlain/(*)', cicek.file, ['node_modules'], {'content-encoding': false}],
         ['get', ['therats/(*)', 'fileswithdots/(*)'], cicek.file, ['node_modules/dale', 'node_modules/teishi/'], true],
         ['get', [/regex\/capt(u+)re(s)?/i, 'string/capt(u+)re(s)?', '/:first/:second/:third'], echo],
         ['get', '(a|b)', echo],
         ['post', ['data', 'upload', 'uploadLimit'], echo],
         ['get', 'upload', reply, '<html><form action="upload" method="post" enctype="multipart/form-data"><input name="field1" value="field1"><input name="field2" value="field2"><input type="file" name="file1"><input type="file" name="file2"><input type="submit" value="Upload file"></form></html>', 'html'],
         ['get', 'data', reply, '<html><form action="data" method="post"><input name="field1" value="field1"><input name="field2" value="field2"><input type="submit" value="Send data"></form></html>', 'html'],
         [
            ['get', 'cookieSet', cookieSet],
            ['get', 'cookieSetUnquoted', cookieSetUnquoted],
            ['get', 'cookieDelete', cookieDelete]
         ],
         ['get', 'buffer', function (request, response) {
            reply (response, 200, toBuffer ('çiçek buffer'));
         }],
         ['get', 'bufferWithType', function (request, response) {
            reply (response, 200, toBuffer ('çiçek buffer'), {'content-type': 'text/plain; charset=utf-8'});
         }],
         ['get', 'fileInvalid', function (request, response) {
            cicek.file (request, response, 'cicek.js', [1]);
         }],
         ['get', 'fileUndefinedPath', function (request, response) {
            cicek.file (request, response, 'cicek.js', [undefined]);
         }],
         ['get', 'fileAbsolute', function (request, response) {
            cicek.file (request, response, __dirname + '/cicek.js');
         }],
         ['get', 'fileAbsoluteWithPaths', function (request, response) {
            cicek.file (request, response, __dirname + '/cicek.js', ['node_modules']);
         }],
         ['get', 'fileClimb', function (request, response) {
            cicek.file (request, response, '../cicek.js', ['node_modules']);
         }],
         ['get', 'fileDotsInside', function (request, response) {
            cicek.file (request, response, 'dale/../dale/dale.js', ['node_modules']);
         }],
         ['get', 'replyTwice', function (request, response) {
            reply (response, 200, 'first');
            reply (response, 200, 'second');
         }],
         ['get', 'replyLate', function (request, response) {
            reply (response, 200, 'first');
            setTimeout (function () {
               reply (response, 200, 'second');
               cicek.file (request, response, 'cicek.js');
            }, 100);
         }],
         ['get', 'fileThenReply', function (request, response) {
            cicek.file (request, response, 'cicek.js');
            reply (response, 200, 'reply');
         }],
         ['get', 'clientError', function (request, response) {
            var data = '', socket = require ('net').connect (8000, 'localhost', function () {socket.write ('GARBAGE\r\n\r\n')});
            socket.on ('data', function (chunk) {data += chunk});
            socket.on ('close', function () {reply (response, 200, data)});
            setTimeout (function () {socket.destroy ()}, 1000);
         }],
         ['get', 'error', function (request, response) {
            throw new Error ('ERROR!');
         }]
      ]);
   }

   else {
      c.ready (function () {

         c.set ('body', {'background-color': 'black', color: 'white'}, true, true);
         c.place ('body', 'beforeEnd', '<pre id="test"></pre>');

         var clog = function () {
            var output = '\n';

            var inner = function (v) {
               if (teishi.simple (v)) return output += v + ' ';
               dale.go (v, function (v2) {
                  inner (v2);
               });
            }

            inner (arguments);

            c.place ('#test', 'beforeEnd', output);
         }

         var state = {};

         var formData = new FormData ();
         formData.append ('field', 'some data');
         var content = '["Apollo Creed", "Ivan Drago"]';
         var blob = new Blob ([content], {type: 'application/json'});

         formData.append ('file', blob);

         var formEmpty = new FormData ();

         var formHack = new FormData ();
         var blob2 = new Blob ([content], {type: 'application/json'});
         formHack.append ('file', blob2, '/..');

         var formClimb = new FormData ();
         formClimb.append ('file', new Blob ([content], {type: 'application/json'}), '../../../climb.txt');

         var formSmall = new FormData ();
         formSmall.append ('file', new Blob (['small'], {type: 'text/plain'}));

         var formMultiple = new FormData ();
         var blob3 = new Blob ([content], {type: 'application/json'});
         var blob4 = new Blob ([content], {type: 'application/json'});
         formMultiple.append ('file', blob3);
         formMultiple.append ('file', blob4);

         var tests = [
            ['Check no crash on error', 'get', 'error', 0],
            ['Get a file from another directory', 'get', 'files/dale/dale.js'],
            ['Check that dots are not enabled by default in file serving', 'get', encodeURIComponent ('files/../id_rsa'), 400],
            ['Null byte in file path is rejected', 'get', 'files/dale/dale.js%00', 400],
            ['Get file with dots in path where possible', 'get', encodeURIComponent ('fileswithdots/../../cicek.js'), 200, function (data, response) {
               state.etag = response.getResponseHeader ('etag');
               return true;
            }],
            ['Check etags for files', 'get', function (state) {return {'if-none-match': state.etag}}, encodeURIComponent ('fileswithdots/../../cicek.js'), 304],
            ['No such path', 'get', 'anypath', 404],
            ['Try other method for that path', 'put', 'files/dale.js', 405],
            // The error is sent as text/plain, so the tester doesn't parse it as JSON.
            ['Invalid arguments to cicek.file', 'get', 'fileInvalid', 500, function (data) {
               return type (data) === 'string' && data.match (/paths/) !== null;
            }],
            ['Undefined path in cicek.file fails validation', 'get', 'fileUndefinedPath', 500, function (data) {
               return type (data) === 'string' && data.match (/paths/) !== null;
            }],
            ['Absolute file without paths is served', 'get', 'fileAbsolute', 200],
            ['Absolute file with paths is looked up inside paths', 'get', 'fileAbsoluteWithPaths', 404],
            ['Explicit file cannot climb out of paths', 'get', 'fileClimb', 400],
            ['Explicit file with dots that stays inside paths is served', 'get', 'fileDotsInside', 200],
            ['A second reply in the same tick is ignored', 'get', 'replyTwice', function (data) {return data === 'first'}],
            ['A reply or file after the response finished does not crash', 'get', 'replyLate', function (data) {return data === 'first'}],
            ['The server is still up after a late reply', 'get', 'replyTwice', function (data) {return data === 'first'}],
            ['A reply while cicek.file opens the file wins', 'get', 'fileThenReply', function (data) {return data === 'reply'}],
            ['Malformed requests get a 400 and the socket is closed', 'get', 'clientError', function (data) {return /^HTTP\/1\.1 400/.test (data)}],
            ['cicek.file sends a weak etag and compresses', 'get', 'files/dale/dale.js', function (data, response) {
               state.fileEtag = response.getResponseHeader ('etag');
               return /^W\/"/.test (state.fileEtag) && response.getResponseHeader ('content-encoding') === 'gzip' && data.length > 0;
            }],
            ['cicek.file etag gives a 304', 'get', function (state) {return {'if-none-match': state.fileEtag}}, 'files/dale/dale.js', 304],
            ['cicek.file without compression', 'get', 'filesPlain/dale/dale.js', function (data, response) {
               return response.getResponseHeader ('content-encoding') === null && data.length > 0;
            }],
            ['Invalid json', 'post', {'content-type': 'application/json'}, 'data', 400],
            ['Urlencoded body', 'post', {'content-type': 'application/x-www-form-urlencoded'}, 'data', 'a=1&b=%C3%B1', 200, function (data) {
               return data.fields && data.fields.a === '1' && data.fields.b === 'ñ';
            }],
            ['Valid json', 'post', {'content-type': 'application/json'}, 'data', '{"much": "data"}', 200, function (data, response) {
               return data && data.body && data.body.much === 'data';
            }],
            ['Valid json without compression', 'post', {'content-type': 'application/json'}, 'data?compression=none', '{"much": "data"}', 200, function (data, response) {
               return data && data.body && data.body.much === 'data' && response.getResponseHeader ('content-encoding') === null;
            }],
            ['cicek.reply compresses', 'get', '/param1/param2/param3', function (data, response) {
               return response.getResponseHeader ('content-encoding') === 'gzip' && data.params.first === 'param1';
            }],
            ['Invalid url', 'post', 'data%', '---', 400],
            ['Badly escaped query', 'get', '/param1/param2/param3?a=11%C0%A2', 400],
            ['Check default headers', 'get', '/param1/param2/param3', function (data, response) {
               return response.getResponseHeader ('x-powered-by') === 'cicek';
            }],
            ['Reply with a buffer', 'get', 'buffer', function (data, response) {
               return data === 'çiçek buffer' && response.getResponseHeader ('content-type') === 'application/octet-stream';
            }],
            ['Reply with a buffer and a content type', 'get', 'bufferWithType', function (data, response) {
               return data === 'çiçek buffer' && response.getResponseHeader ('content-type') === 'text/plain; charset=utf-8';
            }],
            ['Check url parameters', 'get', '/param1/param2/param3', function (data, response) {
               state.etag = response.getResponseHeader ('etag');
               return data.params.first === 'param1' && data.params.second === 'param2' && data.params.third === 'param3';
            }],
            ['Check url parameters with trailing slash', 'get', '/param1/param2/param3/', function (data) {
               return data.params.first === 'param1' && data.params.second === 'param2' && data.params.third === 'param3';
            }],
            ['Check etags for data', 'get', function (state) {return {'if-none-match': state.etag}}, '/param1/param2/param3', 304],
            ['Check parameters', 'get', '/param1/param2/param3?test1=a&test2=b', function (data, response) {
               return data.query.test1 === 'a' && data.query.test2 === 'b';
            }],
            ['Check parameters are decoded only once', 'get', '/param1/param2/param3?test1=1%262&test2=%2B&test3=%2525', function (data, response) {
               return data.query.test1 === '1&2' && data.query.test2 === '+' && data.query.test3 === '%25' && data.query ['2'] === undefined;
            }],
            ['Check url string captures', 'get', 'string/captures', function (data) {
               return data.params ['0'] === 'u' && data.params ['1'] === 's';
            }],
            ['Check url string captures (2)', 'get', 'string/captuuure', function (data) {
               return data.params ['0'] === 'uuu' && data.params ['1'] === undefined;
            }],
            ['Check url regex captures', 'get', 'regex/captures', function (data) {
               return data.params ['0'] === 'u' && data.params ['1'] === 's';
            }],
            ['Check url regex captures (2)', 'get', 'regex/captuuure', function (data) {
               return data.params ['0'] === 'uuu' && data.params ['1'] === undefined;
            }],
            ['Check url alternation (1)', 'get', 'a', function (data) {
               return data.params ['0'] === 'a';
            }],
            ['Check url alternation (2)', 'get', 'b', function (data) {
               return data.params ['0'] === 'b';
            }],
            ['Cookie set', 'get', 'cookieSet'],
            ['Check cookie and tamper it', 'get', '/param1/param2/param3', function (data) {
               if (data.cookie.rat !== 'salad') return false;
               document.cookie = 'rat=somesalad';
               return true;
            }],
            ['Check tampered cookie is ignored', 'get', '/param1/param2/param3', function (data) {
               return data.cookie.rat === undefined;
            }],
            ['Cookie delete', 'get', 'cookieDelete'],
            ['Check that no cookie is present', 'get', '/param1/param2/param3', function (data) {
               return data.cookie === undefined || data.cookie.rat === undefined;
            }],
            ['Cookie set without quotes', 'get', 'cookieSetUnquoted'],
            ['Check unquoted cookie is read', 'get', '/param1/param2/param3', function (data) {
               return data.cookie !== undefined && data.cookie.rat === 'salad';
            }],
            ['Cookie delete (2)', 'get', 'cookieDelete'],
            ['Upload over the size limit gets a 413', 'post', 'uploadLimit', formData, 413],
            ['Upload under the size limit is received', 'post', 'uploadLimit', formSmall, function (data) {
               return data.fileContent === 'small';
            }],
            ['Upload file', 'post', 'upload', formData, function (data) {
               return data.fields.field === 'some data' && data.files.file && data.fileContent === content;
            }],
            ['Upload empty form', 'post', 'upload', formEmpty, function (data) {
               return Object.keys (data.fields).length === 0;
            }],
            ['Upload file to root', 'post', 'upload', formHack, function (data) {
               return data.files.file && data.fileContent === content;
            }],
            ['Upload file with dots in its name stays in the temp folder', 'post', 'upload', formClimb, function (data) {
               return /_climb\.txt$/.test (data.files.file) && data.fileContent === content;
            }],
            ['Upload multiple files', 'post', 'upload', formMultiple, function (data) {
               if (data.fileContent !== content) return false;
               if (! data.files || type (data.files.file) !== 'array' || data.files.file.length !== 2) return false;
               return true;
            }],
         ]

         var doTest = function () {

            var next = tests.shift ();

            var arg = 0;
            var tag     = next [arg++];
            var method  = next [arg++];
            var headers = type (next [arg]) === 'object'   ? next [arg++] : (type (next [arg]) === 'function' ? next [arg++] (state) : {});
            var url     = next [arg++];
            var body    = (type (next [arg]) === 'string' || typeof next [arg] === 'object') ? next [arg++] : '';
            var code    = type (next [arg]) === 'integer'  ? next [arg++] : 200;
            var check   = type (next [arg]) === 'function' ? next [arg++] : undefined;

            clog ('Testing:', tag);

            c.ajax (method, url, headers, body, function (error, result) {
               var response = error || result.xhr;
               var data = response.responseText;
               if ((response.getResponseHeader ('content-type') || '').match (/^application\/json/)) data = teishi.parse (data);
               if (response.status !== code || (check && ! check (data, response))) {
                  if (response.status !== code) clog ('Expecting code', code, 'but received code', response.status);
                  else                          clog ('Check function not passed!');
                  return clog ('\n<b style="color: red">There was an error in test "' + tag + '". Aborting.</b>');
               }
               if (tests.length > 0) {
                  // If we triggered an error, the browser will keep on asking a few times and it might bring down all the workers.
                  // https://www.w3.org/Protocols/rfc2616/rfc2616-sec8.html#sec8.2.4
                  if (code === 0) return setTimeout (doTest, 500);
                  return doTest ();
               }
               clog ('\n<b style="color: green">All tests were successful!</b>');
            });
         }

         doTest ();

      });
   }

}) ();
