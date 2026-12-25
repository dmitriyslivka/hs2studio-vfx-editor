using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Reflection;
using System.Text;

namespace Aether
{
    // Reliable JSON codec for Aether project data. Unity's JsonUtility skips
    // nested custom classes (Project/Layer) in this game build, so project
    // responses and saved files lost the whole layers list. This codec keeps
    // the same JSON shape for the public fields of Project, Layer, Request and Response.
    public static class JsonCodec
    {
        public static string ToJson(object value)
        {
            var sb = new StringBuilder(1024);
            Write(sb, value, 0);
            return sb.ToString();
        }

        private static bool Included(FieldInfo f)
        {
            return f.IsPublic && !f.IsStatic && !f.IsInitOnly && !f.IsNotSerialized;
        }

        private static void Write(StringBuilder sb, object v, int depth)
        {
            if (depth > 64) throw new FormatException("JSON depth");
            if (v == null) { sb.Append("null"); return; }
            string s = v as string;
            if (s != null) { WriteString(sb, s); return; }
            if (v is bool) { sb.Append((bool)v ? "true" : "false"); return; }
            if (v is int || v is long || v is short || v is byte || v is uint || v is ushort || v is sbyte || v is ulong)
            {
                sb.Append(Convert.ToString(v, CultureInfo.InvariantCulture));
                return;
            }
            if (v is float) { sb.Append(((float)v).ToString("R", CultureInfo.InvariantCulture)); return; }
            if (v is double) { sb.Append(((double)v).ToString("R", CultureInfo.InvariantCulture)); return; }
            if (v is decimal) { sb.Append(((decimal)v).ToString(CultureInfo.InvariantCulture)); return; }
            if (v is char) { WriteString(sb, v.ToString()); return; }
            Type type = v.GetType();
            if (type.IsEnum) { sb.Append(Convert.ToInt64(v, CultureInfo.InvariantCulture)); return; }
            IList list = v as IList;
            if (list != null)
            {
                sb.Append('[');
                for (int i = 0; i < list.Count; i++)
                {
                    if (i > 0) sb.Append(',');
                    Write(sb, list[i], depth + 1);
                }
                sb.Append(']');
                return;
            }
            sb.Append('{');
            bool first = true;
            foreach (FieldInfo f in type.GetFields(BindingFlags.Public | BindingFlags.Instance))
            {
                if (!Included(f)) continue;
                object val = f.GetValue(v);
                if (val == null) continue;
                if (!first) sb.Append(',');
                first = false;
                WriteString(sb, f.Name);
                sb.Append(':');
                Write(sb, val, depth + 1);
            }
            sb.Append('}');
        }

        private static void WriteString(StringBuilder sb, string s)
        {
            sb.Append('"');
            foreach (char c in s)
            {
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\b': sb.Append("\\b"); break;
                    case '\f': sb.Append("\\f"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (c < 32) sb.Append("\\u").Append(((int)c).ToString("x4", CultureInfo.InvariantCulture));
                        else sb.Append(c);
                        break;
                }
            }
            sb.Append('"');
        }

        public static T FromJson<T>(string json)
        {
            object root = Parse(json);
            var dict = root as Dictionary<string, object>;
            if (dict == null) throw new FormatException("Expected JSON object");
            return (T)ConvertValue(typeof(T), dict);
        }

        private static object ConvertValue(Type type, object v)
        {
            if (v == null) return type.IsValueType ? Activator.CreateInstance(type) : null;
            if (type == typeof(string)) return System.Convert.ToString(v, CultureInfo.InvariantCulture);
            if (type == typeof(int)) return v is long ? checked((int)(long)v) : (int)System.Convert.ToDouble(v, CultureInfo.InvariantCulture);
            if (type == typeof(float)) return System.Convert.ToSingle(v, CultureInfo.InvariantCulture);
            if (type == typeof(double)) return System.Convert.ToDouble(v, CultureInfo.InvariantCulture);
            if (type == typeof(bool))
            {
                if (v is bool) return v;
                string text = v as string;
                if (text != null) return Boolean.Parse(text);
                return System.Convert.ToBoolean(v, CultureInfo.InvariantCulture);
            }
            if (type.IsEnum) return Enum.ToObject(type, System.Convert.ToInt64(v, CultureInfo.InvariantCulture));
            if (type.IsArray)
            {
                var items = v as List<object>;
                if (items == null) return null;
                Type element = type.GetElementType();
                Array array = Array.CreateInstance(element, items.Count);
                for (int i = 0; i < items.Count; i++) array.SetValue(ConvertValue(element, items[i]), i);
                return array;
            }
            if (type.IsGenericType && type.GetGenericTypeDefinition() == typeof(List<>))
            {
                var items = v as List<object>;
                if (items == null) return null;
                Type element = type.GetGenericArguments()[0];
                IList list = (IList)Activator.CreateInstance(type);
                for (int i = 0; i < items.Count; i++) list.Add(ConvertValue(element, items[i]));
                return list;
            }
            var source = v as Dictionary<string, object>;
            if (source != null && type.IsClass && type != typeof(object))
            {
                object obj = Activator.CreateInstance(type);
                foreach (FieldInfo f in type.GetFields(BindingFlags.Public | BindingFlags.Instance))
                {
                    if (!Included(f)) continue;
                    object raw;
                    if (!source.TryGetValue(f.Name, out raw)) continue;
                    f.SetValue(obj, ConvertValue(f.FieldType, raw));
                }
                return obj;
            }
            if (type.IsInstanceOfType(v)) return v;
            throw new FormatException("Unsupported JSON value for " + type.Name);
        }

        private sealed class Parser
        {
            private readonly string _text;
            private int _pos;
            private int _depth;
            public Parser(string text) { _text = text; }

            public object Parse()
            {
                Skip();
                object value = Value();
                Skip();
                if (_pos != _text.Length) throw new FormatException("Trailing JSON data");
                return value;
            }

            private void Skip()
            {
                while (_pos < _text.Length && Char.IsWhiteSpace(_text[_pos])) _pos++;
            }

            private object Value()
            {
                if (++_depth > 64) throw new FormatException("JSON depth");
                try
                {
                    if (_pos >= _text.Length) throw new FormatException("Unexpected end of JSON");
                    char c = _text[_pos];
                    if (c == '{') return Object();
                    if (c == '[') return Array();
                    if (c == '"') return ReadString();
                    if (c == 't') { Literal("true"); return true; }
                    if (c == 'f') { Literal("false"); return false; }
                    if (c == 'n') { Literal("null"); return null; }
                    if (c == '-' || (c >= '0' && c <= '9')) return Number();
                    throw new FormatException("Unexpected JSON token");
                }
                finally { _depth--; }
            }

            private void Literal(string word)
            {
                if (_pos + word.Length > _text.Length || String.CompareOrdinal(_text, _pos, word, 0, word.Length) != 0)
                    throw new FormatException("Invalid JSON literal");
                _pos += word.Length;
            }

            private Dictionary<string, object> Object()
            {
                var result = new Dictionary<string, object>(StringComparer.Ordinal);
                _pos++;
                Skip();
                if (_pos < _text.Length && _text[_pos] == '}') { _pos++; return result; }
                while (true)
                {
                    Skip();
                    if (_pos >= _text.Length || _text[_pos] != '"') throw new FormatException("Expected JSON key");
                    string key = ReadString();
                    Skip();
                    if (_pos >= _text.Length || _text[_pos] != ':') throw new FormatException("Expected ':'");
                    _pos++;
                    Skip();
                    result[key] = Value();
                    Skip();
                    if (_pos >= _text.Length) throw new FormatException("Unterminated JSON object");
                    char c = _text[_pos++];
                    if (c == '}') return result;
                    if (c != ',') throw new FormatException("Expected ',' or '}'");
                }
            }

            private List<object> Array()
            {
                var result = new List<object>();
                _pos++;
                Skip();
                if (_pos < _text.Length && _text[_pos] == ']') { _pos++; return result; }
                while (true)
                {
                    Skip();
                    result.Add(Value());
                    Skip();
                    if (_pos >= _text.Length) throw new FormatException("Unterminated JSON array");
                    char c = _text[_pos++];
                    if (c == ']') return result;
                    if (c != ',') throw new FormatException("Expected ',' or ']'");
                }
            }

            private string ReadString()
            {
                _pos++;
                var sb = new StringBuilder();
                while (true)
                {
                    if (_pos >= _text.Length) throw new FormatException("Unterminated JSON string");
                    char c = _text[_pos++];
                    if (c == '"') return sb.ToString();
                    if (c != '\\') { sb.Append(c); continue; }
                    if (_pos >= _text.Length) throw new FormatException("Unterminated JSON escape");
                    char e = _text[_pos++];
                    switch (e)
                    {
                        case '"': sb.Append('"'); break;
                        case '\\': sb.Append('\\'); break;
                        case '/': sb.Append('/'); break;
                        case 'b': sb.Append('\b'); break;
                        case 'f': sb.Append('\f'); break;
                        case 'n': sb.Append('\n'); break;
                        case 'r': sb.Append('\r'); break;
                        case 't': sb.Append('\t'); break;
                        case 'u':
                            if (_pos + 4 > _text.Length) throw new FormatException("Invalid unicode escape");
                            sb.Append((char)Int32.Parse(_text.Substring(_pos, 4), NumberStyles.HexNumber, CultureInfo.InvariantCulture));
                            _pos += 4;
                            break;
                        default: throw new FormatException("Invalid JSON escape");
                    }
                }
            }

            private object Number()
            {
                int start = _pos;
                bool fractional = false;
                if (_text[_pos] == '-') _pos++;
                while (_pos < _text.Length)
                {
                    char c = _text[_pos];
                    if (c >= '0' && c <= '9') { _pos++; continue; }
                    if (c == '.' || c == 'e' || c == 'E' || c == '+' || c == '-') { fractional = true; _pos++; continue; }
                    break;
                }
                string token = _text.Substring(start, _pos - start);
                if (!fractional)
                {
                    long integer;
                    if (Int64.TryParse(token, NumberStyles.Integer, CultureInfo.InvariantCulture, out integer)) return integer;
                }
                double number;
                if (Double.TryParse(token, NumberStyles.Float, CultureInfo.InvariantCulture, out number)) return number;
                throw new FormatException("Invalid JSON number");
            }
        }

        private static object Parse(string json)
        {
            if (String.IsNullOrEmpty(json)) throw new FormatException("Empty JSON");
            return new Parser(json).Parse();
        }
    }
}
