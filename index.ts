import express from "express";
import cors from "cors";
import { createServer } from "http";
import socketio from "socket.io";
import { Server } from "socket.io";
import "dotenv/config";
import cookieParser from "cookie-parser";