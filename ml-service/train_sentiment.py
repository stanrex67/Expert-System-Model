# ml-service/train_sentiment.py
import json, pickle
from sklearn.pipeline import FeatureUnion
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.metrics import classification_report, confusion_matrix

fb      = json.load(open("sentiment_data.json"))
intents = json.load(open("intent_data.json"))
data    = fb + [{"text": d["text"], "label": "NEUTRAL"} for d in intents]

texts  = [d["text"].lower().strip() for d in data]
labels = [d["label"] for d in data]

vec = FeatureUnion([
    ("word", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
    ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)),
])
X = vec.fit_transform(texts)
make = lambda: LogisticRegression(max_iter=2000, class_weight="balanced", C=4.0)

pred = cross_val_predict(make(), X, labels, cv=StratifiedKFold(5, shuffle=True, random_state=42))
print(classification_report(labels, pred, digits=2))
classes = sorted(set(labels))
print(classes)
print(confusion_matrix(labels, pred, labels=classes))

model = make().fit(X, labels)
pickle.dump(model, open("sentiment_model.pkl", "wb"))
pickle.dump(vec,   open("sentiment_vectorizer.pkl", "wb"))
print("✅ Sentiment model trained:", classes)