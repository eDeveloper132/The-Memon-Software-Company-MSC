import "dotenv/config";

let username = process.env.MONGO_USERNAME;
let userpass = process.env.MONGO_PASSWORD;

const URI = `mongodb://${username}:${userpass}@ac-nlxrvfb-shard-00-00.hu2spvx.mongodb.net:27017,ac-nlxrvfb-shard-00-01.hu2spvx.mongodb.net:27017,ac-nlxrvfb-shard-00-02.hu2spvx.mongodb.net:27017/?ssl=true&replicaSet=atlas-cyh3oj-shard-0&authSource=admin`;

export default URI;