const { Transform } = require('json2csv');
const { Readable, pipeline } = require('stream');

const emptyStream = new Readable({
  objectMode: true,
  read() {
    this.push(null); // immediately end
  }
});

const json2csv = new Transform({ fields: ['a', 'b'] }, { objectMode: true });

pipeline(emptyStream, json2csv, process.stdout, (err) => {
  if (err) console.error(err);
});
