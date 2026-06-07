/********************************************************************
 * Dalila Mud — web bridge to the CircleMUD telnet engine
 ********************************************************************/
var express = require('express');
var net = require('net');
var fs = require('fs');
var path = require('path');
var app = express();
var http = require('http').Server(app);

var io = require('socket.io')(http);

var Localize = require('localize');
var _x = new Localize(__dirname + '/lang', 'mm/dd/yyyy', 'it-RM');
_x.setLocale('en');

var PORT = process.env.PORT || 4000;
var MUD_HOST = process.env.MUD_HOST || 'localhost';
var MUD_PORT = parseInt(process.env.MUD_PORT, 10) || 6888;

app.set('port', PORT);
app.use(express.static(__dirname + '/public'));
app.set('views', __dirname + '/views');
app.set('view engine', 'ejs');

app.get('/', function (req, res) {
  var bLang = req.acceptsLanguages('it', 'en') || 'en';
  _x.setLocale(bLang);
  console.log(_x.translate('NEW_CON_WEB', bLang));
  res.render('pages/index');
});

// Map viewer page
app.get('/map', function (req, res) {
  res.render('pages/map');
});

// API endpoint to get the wilderness map
app.get('/api/map', function (req, res) {
  var candidatePaths = [
    path.join(__dirname, 'public/wilderness.txt'),
    path.join(__dirname, 'DalilaMudCircle/lib/text/wilderness.txt')
  ];

  function readCandidate(index) {
    if (index >= candidatePaths.length) {
      res.status(404).type('text/plain').send('Map not found');
      return;
    }

    fs.readFile(candidatePaths[index], 'utf8', function (err, mapData) {
      if (!err) {
        res.type('text/plain').send(mapData);
        return;
      }

      if (err.code === 'ENOENT') {
        readCandidate(index + 1);
        return;
      }

      console.error('Error reading map file:', candidatePaths[index], err);
      res.status(500).type('text/plain').send('Unable to load map');
    });
  }

  readCandidate(0);
});

http.listen(PORT, function () {
  console.log(_x.translate('MUD_BOOT', PORT));
  console.log('Bridging browser <-> ' + MUD_HOST + ':' + MUD_PORT);
});

// Strip telnet IAC negotiation bytes (0xFF followed by 2 bytes, or 0xFF 0xFA ... 0xFF 0xF0 for subnegotiation)
function stripTelnet(buf) {
  var out = [];
  for (var i = 0; i < buf.length; i++) {
    if (buf[i] === 0xFF) {
      if (buf[i + 1] === 0xFA) {
        i += 2;
        while (i < buf.length && !(buf[i] === 0xFF && buf[i + 1] === 0xF0)) i++;
        i++; // skip the final 0xF0
      } else {
        i += 2; // skip IAC + verb + option
      }
    } else {
      out.push(buf[i]);
    }
  }
  return Buffer.from(out).toString('utf8');
}

io.on('connection', function (socket) {
  var mud = net.createConnection({ host: MUD_HOST, port: MUD_PORT }, function () {
    socket.emit('output', '[32m*** Connesso a Dalila Mud ***[0m\r\n');
  });

  mud.on('data', function (data) {
    socket.emit('output', stripTelnet(data));
  });

  mud.on('error', function (err) {
    socket.emit('output', '\r\n[31m[bridge] MUD connection error: ' + err.message + '[0m\r\n');
  });

  mud.on('close', function () {
    socket.emit('output', '\r\n[33m*** Connessione chiusa ***[0m\r\n');
    socket.disconnect(true);
  });

  socket.on('command', function (cmd) {
    if (mud.writable) mud.write(String(cmd) + '\r\n');
  });

  socket.on('disconnect', function () {
    if (!mud.destroyed) mud.end();
  });
});
